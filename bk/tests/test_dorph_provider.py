import os
import sqlite3

from src.dorph_provider import resolve_dorph_llm


def test_saved_row_beats_default_llm_provider(tmp_path, monkeypatch):
    db_path = tmp_path / "tran.sqlite"
    con = sqlite3.connect(db_path)
    con.execute(
        """
        CREATE TABLE user_ai_provider (
          user_id TEXT PRIMARY KEY,
          provider TEXT,
          base_url TEXT,
          api_key TEXT,
          model TEXT,
          updated_at TEXT
        )
        """
    )
    con.execute(
        "INSERT INTO user_ai_provider VALUES (?,?,?,?,?,?)",
        ("u", "siliconflow", "https://api.siliconflow.cn/v1", "saved-key", "Qwen/Qwen3-8B", "2026-01-02T00:00:00Z"),
    )
    con.commit()
    con.close()
    monkeypatch.setenv("DORPH_AI_PROVIDER", "gemini")
    monkeypatch.setenv("DORPH_AI_MODEL", "gemini-2.5-flash")
    got = resolve_dorph_llm(env=os.environ, sqlite_path=str(db_path))
    assert got["bk_provider"] == "qwen"
    assert got["model"] == "Qwen/Qwen3-8B"
    assert got["api_key"] == "saved-key"
    assert got["bk_provider"] != "gemini"


def test_siliconflow_env_is_the_only_model(tmp_path, monkeypatch):
    monkeypatch.delenv("DORPH_AI_PROVIDER", raising=False)
    monkeypatch.setenv("MORPH_AI_PROVIDER", "siliconflow")
    monkeypatch.setenv("DORPH_AI_MODEL", "Qwen/Qwen3-8B")
    monkeypatch.setenv("SILICONFLOW_MODEL", "Qwen/Qwen3-8B")
    monkeypatch.setenv("SILICONFLOW_API_KEY", "sf-key")
    monkeypatch.setenv("DORPH_AI_BASE_URL", "https://api.siliconflow.cn/v1")
    monkeypatch.setenv("OPENAI_MODEL", "Qwen/Qwen3.6-27B")
    got = resolve_dorph_llm(env=os.environ, sqlite_path=str(tmp_path / "missing.sqlite"))
    assert got["model"] == "Qwen/Qwen3-8B"
    assert got["api_key"] == "sf-key"
    assert got["base_url"] == "https://api.siliconflow.cn/v1"
    assert got["bk_provider"] == "qwen"


def test_pdf_reader_uses_configured_model(monkeypatch):
    monkeypatch.setattr(
        "src.dorph_provider.complete_with_configured_model",
        lambda prompt, **kwargs: {
            "success": True,
            "result": "ok",
            "provider": "qwen",
            "model": "Qwen/Qwen3-8B",
        },
    )
    from src.pdf_reader import PDFReader

    out = PDFReader()._process_with_ai("career report text", "Summarize")
    assert out["success"] is True
    assert out["result"] == "ok"
    assert out["model"] == "Qwen/Qwen3-8B"
    assert out["system_prompt"] == "Summarize"


def test_scholarforge_roles_share_that_model(monkeypatch):
    monkeypatch.setenv("MORPH_AI_PROVIDER", "siliconflow")
    monkeypatch.setenv("SILICONFLOW_MODEL", "Qwen/Qwen3-8B")
    monkeypatch.setenv("SILICONFLOW_API_KEY", "sf-key")
    monkeypatch.setenv("DORPH_AI_BASE_URL", "https://api.siliconflow.cn/v1")
    from src.config import settings
    from src.scholar_forge_service import ROLE_IMAGE, ROLE_ORGANIZER, ROLE_WRITER, _role_llm_config

    monkeypatch.setattr(settings, "scholar_forge_organizer_provider", "gemini")
    monkeypatch.setattr(settings, "scholar_forge_organizer_model", "gemini-2.5-flash")
    monkeypatch.setattr(settings, "scholar_forge_writer_model", "gemini-2.5-pro")
    monkeypatch.setattr(settings, "scholar_forge_image_model", "qwen-vl-ocr")
    organizer = _role_llm_config(ROLE_ORGANIZER)
    writer = _role_llm_config(ROLE_WRITER)
    image = _role_llm_config(ROLE_IMAGE)
    assert organizer.model == writer.model == image.model == "Qwen/Qwen3-8B"
    assert organizer.base_url == "https://api.siliconflow.cn/v1"
    assert "gemini" not in organizer.provider
