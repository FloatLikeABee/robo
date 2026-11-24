#!/usr/bin/env python3
"""MCP server exposing Robodoo (Odoo 20) over its JSON-RPC API.

Runs under the pewdysseus venv (which ships `mcp`). It talks to Odoo purely over
HTTP JSON-RPC, so it needs no Odoo import and no extra deps beyond the stdlib.

Connection comes from the env the McpServer row carries:
  ROBODOO_URL (default http://127.0.0.1:7031), ROBODOO_DB, ROBODOO_LOGIN, ROBODOO_PASSWORD.

Full read/write/delete: the agent can search_read/create/write/unlink/call any model.
"""
import asyncio
import json
import os
import urllib.request

from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import Tool, TextContent


class OdooError(Exception):
    pass


class OdooClient:
    """Minimal Odoo JSON-RPC client. `_transport` is the seam tests replace."""

    def __init__(self, url, db, login, password):
        self.url = url.rstrip("/") + "/jsonrpc"
        self.db = db
        self.login = login
        self.password = password
        self.uid = None
        self._id = 0

    def _transport(self, payload):
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            self.url, data=data, headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def _rpc(self, service, method, args):
        self._id += 1
        reply = self._transport({
            "jsonrpc": "2.0",
            "method": "call",
            "params": {"service": service, "method": method, "args": args},
            "id": self._id,
        })
        if reply.get("error"):
            err = reply["error"]
            msg = err.get("data", {}).get("message") or err.get("message") or str(err)
            raise OdooError(msg)
        return reply.get("result")

    def authenticate(self):
        uid = self._rpc("common", "authenticate", [self.db, self.login, self.password, {}])
        if not uid:
            raise OdooError("authentication failed (check ROBODOO_LOGIN/PASSWORD/DB)")
        self.uid = uid
        return uid

    def execute_kw(self, model, method, args=None, kwargs=None):
        if self.uid is None:
            self.authenticate()
        return self._rpc("object", "execute_kw", [
            self.db, self.uid, self.password, model, method, args or [], kwargs or {},
        ])


server = Server("robodoo")

_client = None


def client():
    global _client
    if _client is None:
        _client = OdooClient(
            os.environ.get("ROBODOO_URL", "http://127.0.0.1:7031"),
            os.environ.get("ROBODOO_DB", "robodoo"),
            os.environ.get("ROBODOO_LOGIN", "admin"),
            os.environ.get("ROBODOO_PASSWORD", "admin"),
        )
    return _client


TOOLS = [
    Tool(
        name="odoo_search_read",
        description="Search and read records of an Odoo model. domain is an Odoo search domain, e.g. [[\"name\",\"ilike\",\"acme\"]].",
        inputSchema={
            "type": "object",
            "properties": {
                "model": {"type": "string"},
                "domain": {"type": "array", "default": []},
                "fields": {"type": "array", "items": {"type": "string"}, "default": []},
                "limit": {"type": "integer", "default": 80},
                "offset": {"type": "integer", "default": 0},
            },
            "required": ["model"],
        },
    ),
    Tool(
        name="odoo_fields",
        description="List the fields of an Odoo model (name, type, required, relation).",
        inputSchema={
            "type": "object",
            "properties": {"model": {"type": "string"}},
            "required": ["model"],
        },
    ),
    Tool(
        name="odoo_create",
        description="Create a record. Returns the new id.",
        inputSchema={
            "type": "object",
            "properties": {"model": {"type": "string"}, "values": {"type": "object"}},
            "required": ["model", "values"],
        },
    ),
    Tool(
        name="odoo_write",
        description="Update records by id. Returns true on success.",
        inputSchema={
            "type": "object",
            "properties": {
                "model": {"type": "string"},
                "ids": {"type": "array", "items": {"type": "integer"}},
                "values": {"type": "object"},
            },
            "required": ["model", "ids", "values"],
        },
    ),
    Tool(
        name="odoo_unlink",
        description="Delete records by id. Permanent, no undo. Returns true on success.",
        inputSchema={
            "type": "object",
            "properties": {
                "model": {"type": "string"},
                "ids": {"type": "array", "items": {"type": "integer"}},
            },
            "required": ["model", "ids"],
        },
    ),
    Tool(
        name="odoo_call",
        description="Call an arbitrary method on an Odoo model (escape hatch).",
        inputSchema={
            "type": "object",
            "properties": {
                "model": {"type": "string"},
                "method": {"type": "string"},
                "args": {"type": "array", "default": []},
                "kwargs": {"type": "object", "default": {}},
            },
            "required": ["model", "method"],
        },
    ),
]


@server.list_tools()
async def list_tools():
    return TOOLS


def _dispatch(name, a):
    c = client()
    if name == "odoo_search_read":
        return c.execute_kw(a["model"], "search_read", [a.get("domain", [])], {
            "fields": a.get("fields", []),
            "limit": a.get("limit", 80),
            "offset": a.get("offset", 0),
        })
    if name == "odoo_fields":
        return c.execute_kw(a["model"], "fields_get", [], {
            "attributes": ["string", "type", "required", "relation"],
        })
    if name == "odoo_create":
        return c.execute_kw(a["model"], "create", [a["values"]])
    if name == "odoo_write":
        return c.execute_kw(a["model"], "write", [a["ids"], a["values"]])
    if name == "odoo_unlink":
        return c.execute_kw(a["model"], "unlink", [a["ids"]])
    if name == "odoo_call":
        return c.execute_kw(a["model"], a["method"], a.get("args", []), a.get("kwargs", {}))
    raise OdooError(f"unknown tool {name}")


@server.call_tool()
async def call_tool(name, arguments):
    try:
        result = await asyncio.to_thread(_dispatch, name, arguments or {})
        text = json.dumps(result, default=str, ensure_ascii=False)
    except Exception as exc:  # surface Odoo/transport errors to the agent, don't crash
        text = json.dumps({"error": str(exc)})
    return [TextContent(type="text", text=text)]


async def _main():
    async with stdio_server() as (read, write):
        await server.run(read, write, server.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(_main())
