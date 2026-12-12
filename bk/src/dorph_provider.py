"""Resolve the model bk should call from Dorph's one provider."""

import os
import sqlite3
from typing import Optional


def _sqlite_path() -> str:
    raw = os.environ.get("TRAN_SQLITE_PATH", "").strip()
    if raw and os.path.isabs(raw):
        return raw
    here = os.path.abspath(os.path.dirname(__file__))
    while True:
        if os.path.isfile(os.path.join(here, "start-all.sh")):
            rel = raw or os.path.join("dorph", "data", "tran.sqlite")
            if rel.startswith("./data"):
                rel = os.path.join("dorph", rel[2:])
            return os.path.join(here, rel)
        parent = os.path.dirname(here)
        if parent == here:
            return raw
        here = parent


def _bk_provider(provider: str) -> str:
    name = (provider or "").strip().lower()
    if name == "gemini":
        return "gemini"
    if name == "mistral":
        return "mistral"
    if name == "groq":
        return "groq"
    return "qwen"


def _repo_dotenv() -> dict:
    """Repo-root .env values. Process env wins; this covers a process that did not export the file."""
    here = os.path.abspath(os.path.dirname(__file__))
    while True:
        if os.path.isfile(os.path.join(here, "start-all.sh")):
            path = os.path.join(here, ".env")
            break
        parent = os.path.dirname(here)
        if parent == here:
            return {}
        here = parent
    else:
        return {}
    out = {}
    try:
        with open(path, encoding="utf-8") as handle:
            for line in handle:
                text = line.strip()
                if not text or text.startswith("#") or "=" not in text:
                    continue
                key, value = text.split("=", 1)
                out[key.strip()] = value.strip().strip('"').strip("'")
    except OSError:
        return {}
    return out


def _env_first(env: dict, *names: str) -> str:
    file_env = _repo_dotenv()
    for name in names:
        value = (env.get(name) or file_env.get(name) or "").strip()
        if value:
            return value
    return ""


def _env_llm(env: dict) -> Optional[dict]:
    """The one env model Dorph chat uses. Role-specific vars are not read."""
    provider = _env_first(env, "DORPH_AI_PROVIDER", "MORPH_AI_PROVIDER").lower()
    model = _env_first(env, "DORPH_AI_MODEL", "MORPH_AI_MODEL")
    base = _env_first(env, "DORPH_AI_BASE_URL", "MORPH_AI_BASE_URL").rstrip("/")
    key = _env_first(env, "DORPH_AI_API_KEY", "MORPH_AI_API_KEY", "DASHSCOPE_API_KEY")
    if provider == "siliconflow" or (not provider and _env_first(env, "SILICONFLOW_API_KEY")):
        provider = "siliconflow"
        key = _env_first(env, "SILICONFLOW_API_KEY") or key
        model = _env_first(env, "SILICONFLOW_MODEL") or model
        base = _env_first(env, "SILICONFLOW_BASE_URL") or base or "https://api.siliconflow.cn/v1"
    if not key or not model:
        return None
    if not provider:
        provider = "dashscope"
    return {
        "bk_provider": _bk_provider(provider),
        "base_url": base,
        "api_key": key,
        "model": model,
    }


def complete_with_configured_model(prompt: str, *, temperature: float = 0.7, max_tokens: int = 8192):
    """Call the one configured model. None when it is not configured."""
    cfg = resolve_dorph_llm()
    if not cfg or not (cfg.get("api_key") or "").strip() or not (cfg.get("model") or "").strip():
        return None
    from qwen_caller import QwenCaller

    caller = QwenCaller(
        api_key=cfg["api_key"],
        model=cfg["model"],
        base_url=(cfg.get("base_url") or "").rstrip("/"),
        temperature=temperature,
        max_tokens=max_tokens,
        timeout=180,
    )
    try:
        text = caller.generate(prompt)
    except Exception as exc:
        return {"success": False, "error": f"Error processing with AI: {exc}"}
    return {
        "success": True,
        "result": text,
        "provider": cfg.get("bk_provider") or "qwen",
        "model": cfg["model"],
    }


def resolve_dorph_llm(env: Optional[dict] = None, sqlite_path: Optional[str] = None):
    """Saved Dorph chat provider, else the one DORPH_AI_/SiliconFlow model."""
    env = os.environ if env is None else env
    path = sqlite_path or _sqlite_path()
    if path and os.path.isfile(path):
        try:
            con = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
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
            finally:
                con.close()
            if row:
                return {
                    "bk_provider": _bk_provider(row[0]),
                    "base_url": (row[1] or "").rstrip("/"),
                    "api_key": row[2] or "",
                    "model": (row[3] or "").strip(),
                }
        except sqlite3.Error:
            pass
    return _env_llm(env)
