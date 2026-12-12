#!/usr/bin/env python3
"""Point Pewdysseus at the AI provider Dorph is using.

The saved Dorph chat provider wins. With no saved row, the root env
(DORPH_AI_PROVIDER, or DashScope via DORPH_AI_*) is used.
"""

import json
import os
import sqlite3
import sys
from pathlib import Path
from urllib.parse import urlparse

# id, key env, extra key envs, base env, extra base envs, default base, default model, needs key
CATALOG = {
    "openai": ("OPENAI_API_KEY", (), "OPENAI_BASE_URL", (), "https://api.openai.com/v1", "gpt-4.1", True),
    "anthropic": ("ANTHROPIC_API_KEY", (), "ANTHROPIC_BASE_URL", (), "https://api.anthropic.com", "claude-sonnet-5", True),
    "xai": ("XAI_API_KEY", (), "XAI_BASE_URL", (), "https://api.x.ai/v1", "grok-4.3", True),
    "gemini": ("GEMINI_API_KEY", (), "GEMINI_BASE_URL", (), "https://generativelanguage.googleapis.com/v1beta/openai", "gemini-2.5-flash", True),
    "openrouter": ("OPENROUTER_API_KEY", (), "OPENROUTER_BASE_URL", (), "https://openrouter.ai/api/v1", "openai/gpt-4.1", True),
    "ollama": ("", (), "OLLAMA_BASE_URL", (), "http://127.0.0.1:11434/v1", "llama3.3", False),
    "dashscope": (
        "DASHSCOPE_API_KEY",
        ("DORPH_AI_API_KEY", "TRAN_QWEN_API_KEY"),
        "DASHSCOPE_BASE_URL",
        ("DORPH_AI_BASE_URL", "TRAN_QWEN_BASE_URL"),
        "https://dashscope.aliyuncs.com/compatible-mode/v1",
        "qwen3-max",
        True,
    ),
    "mistral": ("MISTRAL_API_KEY", (), "MISTRAL_BASE_URL", (), "https://api.mistral.ai/v1", "mistral-large-latest", True),
    "groq": ("GROQ_API_KEY", (), "GROQ_BASE_URL", (), "https://api.groq.com/openai/v1", "openai/gpt-oss-120b", True),
    "openai-compatible": ("OPENAI_COMPATIBLE_API_KEY", (), "OPENAI_COMPATIBLE_BASE_URL", (), "", "", True),
    "nvidia": ("NVIDIA_API_KEY", (), "NVIDIA_BASE_URL", (), "https://integrate.api.nvidia.com/v1", "nvidia/nemotron-3-ultra-550b-a55b", True),
    "siliconflow": ("SILICONFLOW_API_KEY", (), "SILICONFLOW_BASE_URL", (), "https://api.siliconflow.cn/v1", "Qwen/Qwen3.6-27B", True),
}

ENDPOINT_ID = "dorph"


def _env(env, name):
    return (env.get(name) or "").strip()


def _first(env, names):
    for name in names:
        if not name:
            continue
        value = _env(env, name)
        if value:
            return value
    return ""


def tran_sqlite(root, env):
    raw = _env(env, "TRAN_SQLITE_PATH") or "./data/tran.sqlite"
    path = Path(raw)
    if not path.is_absolute():
        path = Path(root) / "dorph" / path
    return path


def saved_provider(path):
    if not path.is_file():
        return None
    try:
        con = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    except sqlite3.Error:
        return None
    try:
        row = con.execute(
            """
            SELECT provider, base_url, api_key, model
            FROM user_ai_provider
            WHERE trim(provider) != '' AND trim(model) != ''
            ORDER BY updated_at DESC
            LIMIT 1
            """
        ).fetchone()
    except sqlite3.Error:
        return None
    finally:
        con.close()
    if not row:
        return None
    return {
        "provider": row[0].strip().lower(),
        "base_url": (row[1] or "").strip().rstrip("/"),
        "api_key": row[2] or "",
        "model": row[3].strip(),
    }


def from_env(env):
    provider = _env(env, "DORPH_AI_PROVIDER").lower()
    if provider == "":
        provider = "dashscope"
        spec = CATALOG[provider]
        model = _first(env, ("DORPH_AI_MODEL", "GEMINI_MODEL", "TRAN_QWEN_MODEL")) or spec[5]
        key = _first(env, (spec[0], *spec[1], "GEMINI_API_KEY"))
        base = _first(env, (spec[2], *spec[3])) or spec[4]
        return _finish(provider, base, key, model, spec[6])
    spec = CATALOG.get(provider)
    if spec is None:
        raise SystemExit(f"DORPH_AI_PROVIDER {provider} is not a known provider")
    model = _env(env, "DORPH_AI_MODEL")
    if provider == "siliconflow" and _env(env, "SILICONFLOW_MODEL"):
        model = _env(env, "SILICONFLOW_MODEL")
    elif provider != "dashscope" and model in ("", "qwen3-max"):
        model = spec[5]
    if not model:
        model = spec[5]
    key = _first(env, (spec[0], *spec[1]))
    base = _first(env, (spec[2], *spec[3])) or spec[4]
    return _finish(provider, base, key, model, spec[6])


def _finish(provider, base, key, model, needs_key):
    base = base.rstrip("/")
    if needs_key and not key:
        raise SystemExit(f"Dorph provider {provider} has no API key")
    if not base or not model:
        raise SystemExit(f"Dorph provider {provider} needs a base URL and a model")
    return {"provider": provider, "base_url": base, "api_key": key, "model": model}


def resolve(root, env):
    saved = saved_provider(tran_sqlite(root, env))
    if saved is None:
        return from_env(env)
    spec = CATALOG.get(saved["provider"])
    base = saved["base_url"]
    key = saved["api_key"]
    needs_key = True
    if spec is not None:
        needs_key = spec[6]
        if not base:
            base = _first(env, (spec[2], *spec[3])) or spec[4]
        if not key:
            key = _first(env, (spec[0], *spec[1]))
    return _finish(saved["provider"], base, key, saved["model"], needs_key)


def apply(root):
    root = Path(root)
    home = root / "pewdysseus"
    sys.path.insert(0, str(home))
    os.chdir(home)
    chosen = resolve(root, os.environ)
    from core.database import ModelEndpoint, SessionLocal, init_db
    from src.settings import load_settings, save_settings

    init_db()
    db = SessionLocal()
    try:
        row = db.get(ModelEndpoint, ENDPOINT_ID)
        pinned = json.dumps([chosen["model"]])
        if row is None:
            row = ModelEndpoint(
                id=ENDPOINT_ID,
                name="Dorph",
                base_url=chosen["base_url"],
                api_key=chosen["api_key"] or None,
                is_enabled=True,
                pinned_models=pinned,
                endpoint_kind="api",
                model_type="llm",
            )
            db.add(row)
        else:
            row.name = "Dorph"
            row.base_url = chosen["base_url"]
            row.api_key = chosen["api_key"] or None
            row.is_enabled = True
            row.pinned_models = pinned
            row.endpoint_kind = "api"
        db.commit()
    finally:
        db.close()
    settings = load_settings()
    settings["default_endpoint_id"] = ENDPOINT_ID
    settings["default_model"] = chosen["model"]
    save_settings(settings)
    host = urlparse(chosen["base_url"]).netloc or chosen["base_url"]
    print(f"Pewdysseus uses Dorph provider {chosen['provider']} model {chosen['model']} at {host}")


def _check():
    import tempfile

    env = {
        "DORPH_AI_API_KEY": "env-key",
        "DORPH_AI_MODEL": "qwen3-max",
        "DORPH_AI_BASE_URL": "https://dashscope.aliyuncs.com/compatible-mode/v1",
    }
    got = from_env(env)
    assert got["provider"] == "dashscope" and got["api_key"] == "env-key" and got["model"] == "qwen3-max", got
    env["DORPH_AI_PROVIDER"] = "openai"
    env["OPENAI_API_KEY"] = "oa-key"
    got = from_env(env)
    assert got["provider"] == "openai" and got["api_key"] == "oa-key" and got["base_url"] == "https://api.openai.com/v1", got
    assert got["model"] == "gpt-4.1", got
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        db_dir = root / "dorph" / "data"
        db_dir.mkdir(parents=True)
        db_path = db_dir / "tran.sqlite"
        con = sqlite3.connect(db_path)
        con.execute(
            """
            CREATE TABLE user_ai_provider (
              user_id TEXT PRIMARY KEY, provider TEXT, base_url TEXT,
              api_key TEXT, model TEXT, updated_at TEXT
            )
            """
        )
        con.execute(
            "INSERT INTO user_ai_provider VALUES (?,?,?,?,?,?)",
            ("u", "openai", "https://api.example/v1", "saved-key", "gpt-4.1", "2026-01-02T00:00:00Z"),
        )
        con.commit()
        con.close()
        got = resolve(root, env)
        assert got["api_key"] == "saved-key" and got["base_url"] == "https://api.example/v1", got
    print("pewdysseus provider check ok")


if __name__ == "__main__":
    if "--check" in sys.argv:
        _check()
    else:
        repo = Path(__file__).resolve().parents[1]
        apply(repo)
