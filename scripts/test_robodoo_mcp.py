#!/usr/bin/env python3
"""Self-check for the Robodoo MCP JSON-RPC client. Run with the pewdysseus venv:

    pewdysseus/.venv/bin/python scripts/test_robodoo_mcp.py

Exercises the client wire format and tool dispatch with a fake transport; no
running Odoo required.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import robodoo_mcp as m


def make_client(script):
    """OdooClient whose transport returns scripted results and records payloads."""
    c = m.OdooClient("http://x", "robodoo", "admin", "secret")
    calls = []

    def fake(payload):
        calls.append(payload)
        p = payload["params"]
        key = (p["service"], p["method"])
        if key == ("common", "authenticate"):
            return {"result": 7}
        return {"result": script.get(key)}

    c._transport = fake
    return c, calls


def test_authenticate_and_execute():
    c, calls = make_client({("object", "execute_kw"): [{"id": 1, "name": "Acme"}]})
    rows = c.execute_kw("res.partner", "search_read", [[["is_company", "=", True]]],
                        {"fields": ["name"], "limit": 10, "offset": 0})
    assert c.uid == 7, c.uid
    assert rows == [{"id": 1, "name": "Acme"}], rows
    # First call authenticates, second is the object call with full positional args.
    assert calls[0]["params"]["method"] == "authenticate"
    args = calls[1]["params"]["args"]
    assert args[0] == "robodoo" and args[1] == 7 and args[2] == "secret", args
    assert args[3] == "res.partner" and args[4] == "search_read", args
    assert args[5] == [[["is_company", "=", True]]] and args[6]["limit"] == 10, args


def test_error_raises():
    c = m.OdooClient("http://x", "db", "u", "p")
    c._transport = lambda payload: {"error": {"data": {"message": "boom"}}}
    try:
        c.authenticate()
    except m.OdooError as e:
        assert "boom" in str(e), e
    else:
        raise AssertionError("expected OdooError")


def test_dispatch_builds_calls():
    recorded = {}

    class Fake:
        def execute_kw(self, model, method, args=None, kwargs=None):
            recorded["call"] = (model, method, args, kwargs)
            return {"ok": True}

    m._client = Fake()
    m._dispatch("odoo_create", {"model": "res.partner", "values": {"name": "Z"}})
    assert recorded["call"] == ("res.partner", "create", [{"name": "Z"}], None), recorded["call"]
    m._dispatch("odoo_unlink", {"model": "res.partner", "ids": [5]})
    assert recorded["call"] == ("res.partner", "unlink", [[5]], None), recorded["call"]
    m._dispatch("odoo_write", {"model": "x", "ids": [1], "values": {"a": 2}})
    assert recorded["call"] == ("x", "write", [[1], {"a": 2}], None), recorded["call"]
    m._client = None  # reset global


def test_tool_schemas():
    names = {t.name for t in m.TOOLS}
    assert names == {
        "odoo_search_read", "odoo_fields", "odoo_create",
        "odoo_write", "odoo_unlink", "odoo_call",
    }, names
    for t in m.TOOLS:
        assert t.inputSchema["type"] == "object"
        assert "model" in t.inputSchema["properties"]


if __name__ == "__main__":
    test_authenticate_and_execute()
    test_error_raises()
    test_dispatch_builds_calls()
    test_tool_schemas()
    print("robodoo mcp check ok")
