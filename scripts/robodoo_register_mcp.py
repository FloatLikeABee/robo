#!/usr/bin/env python3
"""Register the Robodoo MCP server in Pewdysseus so the agent can drive Odoo.

Run with the pewdysseus venv python (it imports pewdysseus core.database). Upserts
one row in the `mcp_servers` table pointing at scripts/robodoo_mcp.py, with the
Odoo connection carried in the row's env. Mirrors scripts/pewdysseus_provider.py.
"""
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVER_ID = "robodoo"


def read_env_file(path):
    out = {}
    if not path.is_file():
        return out
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        out[key.strip()] = value.strip().strip('"').strip("'")
    return out


def build_env(cfg):
    bind = cfg.get("ROBODOO_BIND", "127.0.0.1")
    port = cfg.get("ROBODOO_PORT", "7031")
    return {
        "ROBODOO_URL": f"http://{bind}:{port}",
        "ROBODOO_DB": cfg.get("ROBODOO_DB_NAME", "robodoo"),
        "ROBODOO_LOGIN": cfg.get("ROBODOO_LOGIN", "admin"),
        "ROBODOO_PASSWORD": cfg.get("ROBODOO_PASSWORD", "admin"),
    }


def apply():
    home = ROOT / "pewdysseus"
    sys.path.insert(0, str(home))
    os.chdir(home)
    from core.database import McpServer, SessionLocal, init_db

    cfg = read_env_file(ROOT / "robodoo.env")
    command = str(ROOT / "pewdysseus" / ".venv" / "bin" / "python")
    args = json.dumps([str(ROOT / "scripts" / "robodoo_mcp.py")])
    env = json.dumps(build_env(cfg))

    init_db()
    db = SessionLocal()
    try:
        row = db.get(McpServer, SERVER_ID)
        now = datetime.now(timezone.utc)
        if row is None:
            row = McpServer(
                id=SERVER_ID, name="Robodoo (Odoo)", transport="stdio",
                command=command, args=args, env=env, is_enabled=True,
                created_at=now, updated_at=now,
            )
            db.add(row)
        else:
            row.name = "Robodoo (Odoo)"
            row.transport = "stdio"
            row.command = command
            row.args = args
            row.env = env
            row.is_enabled = True
            row.updated_at = now
        db.commit()
    finally:
        db.close()
    print(f"Registered Robodoo MCP server (id={SERVER_ID}) for Pewdysseus")


if __name__ == "__main__":
    apply()
