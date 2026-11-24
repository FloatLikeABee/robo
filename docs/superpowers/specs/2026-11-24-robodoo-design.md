# robodoo — design

Date: 2026-11-24
Status: approved (design); implementation plan to follow.

## Goal

Adapt upstream [Odoo](https://github.com/odoo/odoo) into the robo/Dorph stack as
**robodoo**, mirroring the existing `pewdysseus` and `notable` integrations, plus an
AI-control surface that the Dorph/Pewdysseus agent drives over Odoo's JSON-RPC API
with full read/write/delete access.

This follows the house pattern for adapting an upstream app:

- git submodule under a renamed folder, pinned to an upstream commit;
- branding applied at startup from a patch in `patches/` (upstream source stays clean,
  license preserved);
- a serve wrapper in `scripts/`;
- a root `*.env` copied into place on start;
- full `start-all.sh` registration (port, venv, env, deps, branding, serve, URL, `all`
  list, service-name cases);
- opened from the Dorph AI header, keeping its own login (as `pewdysseus` does).

## Key decisions (from brainstorming)

- **AI control shape:** Dorph/Pewdysseus agent drives Odoo through a stdio MCP server
  wrapping Odoo's JSON-RPC API. Registered as a configured MCP server in Pewdysseus's
  `mcp_servers` DB table (the `command` path), not a Pewdysseus built-in — keeps robodoo
  self-contained.
- **Write scope:** full read / write / delete, no confirmation gate (user's explicit
  choice). Risk accepted: a bad `odoo_unlink` permanently deletes ERP records.
- **Run mode:** native venv (matches pewdysseus), not Docker.
- **Postgres:** no Docker available. Use the already-installed Homebrew
  `postgresql@16` binaries to run a **private, app-owned cluster** under
  `robodoo/data/pg` on `127.0.0.1:5433`, managed by `start-all.sh`. The existing
  system Postgres on 5432 is left untouched.

## Components

1. **Submodule** `robodoo/` → `https://github.com/odoo/odoo.git`, pinned to a commit on
   the latest stable branch. Added to `.gitmodules`. Upstream `LICENSE` kept
   (Odoo Community = LGPL-3).

2. **Postgres (native)** — private cluster at `robodoo/data/pg` on `127.0.0.1:5433`:
   - `start-all.sh` runs `initdb` on first run, `pg_ctl start` on each boot (before
     Odoo), creates the `odoo` role + database if absent, and `pg_ctl stop` on shutdown.
   - Binaries resolved from the brew prefix (`/opt/homebrew/opt/postgresql@16/bin`).
   - If binaries are missing, robodoo is skipped with a `brew install postgresql@16`
     hint — same graceful-skip pattern as the Chroma/Docker and Notable-tree cases.

3. **Serve wrapper** `scripts/robodoo_serve.py`:
   - venv at `robodoo/.venv`, installed from Odoo's `requirements.txt`;
   - runs `odoo-bin` bound to `127.0.0.1:7031` against the 5433 cluster;
   - generates an `odoo.conf` from env (db host/port/user/password, admin/master
     password, addons path, `list_db=False`).

4. **Branding** `patches/robodoo-branding.patch` — minimal retitle to "Robodoo"
   (web title / login screen). Applied at startup if not already present, mirroring
   `ensure_pewdysseus_branding` (idempotent grep-then-apply).

5. **Root `robodoo.env`** — copied into place on start (like `pewdysseus.env`):
   bind host/port, db DSN for 5433, admin + master password, and an Odoo API key the
   MCP server authenticates with. No Dorph session token.

6. **`start-all.sh` registration**:
   - port map: `robodoo` → 7031;
   - `ensure_robodoo_venv`, `ensure_robodoo_env`, `ensure_robodoo_postgres`,
     `ensure_robodoo_branding`, then `start_service robodoo …`;
   - `robodoo_register_mcp` run on start to upsert the MCP row (see component 7);
   - URL `http://127.0.0.1:7031`; `robodoo` added to the `all` list and the
     service-name case blocks;
   - graceful skip when the tree or Postgres binaries are missing.
   - Opened from the Dorph AI header; robodoo keeps its own Odoo login (no shared
     Dorph cookie — same as pewdysseus's separate login).

7. **AI control** `scripts/robodoo_mcp.py` — stdio MCP server (same `mcp.server` /
   `stdio_server` shape as `pewdysseus/mcp_servers/*.py`) wrapping Odoo JSON-RPC:
   - `odoo_search_read(model, domain, fields, limit, offset)`
   - `odoo_create(model, values)`
   - `odoo_write(model, ids, values)`
   - `odoo_unlink(model, ids)`
   - `odoo_fields(model)` — introspection via `fields_get`
   - `odoo_call(model, method, args, kwargs)` — generic escape hatch
   - Auth: JSON-RPC `common.authenticate` with db/login/API-key from `robodoo.env`.
   - Registration: `scripts/robodoo_register_mcp.py` upserts a row into Pewdysseus's
     `mcp_servers` table (command = `robodoo/.venv/bin/python scripts/robodoo_mcp.py`,
     stdio transport), mirroring how `scripts/pewdysseus_provider.py` syncs the provider.

## Testing

- `scripts/test_robodoo_mcp.py` — asserts the MCP tool schemas and a mocked JSON-RPC
  round-trip (the one genuinely new client/parser). This is the required self-check for
  new non-trivial logic.
- Reuse the existing start-all graceful-skip test style for the Postgres-missing and
  tree-missing paths.

## Explicitly out of scope

- Confirmation gate on writes (user chose full access).
- Multi-worker / production Odoo tuning.
- Preselecting HR/accounting/CRM modules — ships stock Odoo; modules installed in-app.
- SSO between Dorph and Odoo — robodoo has its own login, like pewdysseus.

## Known risks / open implementation questions

- AI has unconfirmed full delete on a real ERP database; no undo.
- The private 5433 cluster duplicates Postgres on the machine (5432 untouched).
- Not yet verified: that Odoo's current stable branch pins cleanly as a submodule, and
  that its pip dependencies build on this Mac without `wkhtmltopdf` / native system libs.
  This is the first thing the implementation plan must de-risk.
