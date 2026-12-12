# Dorph AI and DorphNotes

Go API + React SPA. **Dorph AI** is the system chat (port **3031**). **DorphNotes** at `/dorphdata` is Tasks, Timelines, Big notes, Research, Event Logs, Contents & Data, and Documents. Documents (`/dorphdata/documents`) is Articles and ScholarForge. Generate and export call the bk document APIs.

New accounts are created in Invite Signup at `http://localhost:3051` (`invite-signup-ui`). Nav, Research publish, and redeem/admin flows: [`docs/agents/03-dorph.md`](../docs/agents/03-dorph.md).

This is not a Transfinder, school, or SQL Server product. Agent notes: [`docs/agents/03-dorph.md`](../docs/agents/03-dorph.md).

## Stack

| Layer | |
|-------|--|
| Backend | Go, Gin, Badger, SQLite (`TRAN_SQLITE_PATH`) |
| Frontend | React 18 (CRA) |
| Auth | Dorph JWT + bcrypt (`plat_users` in SQLite). Chat, admin, and every method on `/api/tran`, `/api/forms`, `/api/knowledge`, and `/api/graph` require that JWT. `X-User-*` headers are not a session. Published HTML GETs stay reachable without it (see below). |

Ports: API **9090**, UI **3031**.

## Run

From the repo root (Dorph API must be up for login):

```bash
cp .env.example .env
./start-all.sh start dorph
```

Or manually: build/run `dorph/` then `cd frontend && npm start`. On macOS, prefer `go build` over `go run` (Badger `LC_UUID`). `start-all.sh` already builds.

Default login: see the [root README](../README.md).

## Config

Repo-root `.env` (nested leftover `.env` is ignored):

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `9090` | API |
| `TRAN_SQLITE_PATH` | `./data/tran.sqlite` | DorphNotes + `plat_users` |
| `DB_PATH` | app Badger | Chat / forms KV |
| `DORPH_AI_API_KEY` | _(empty)_ | DashScope / Qwen |
| `DORPH_ENV` | unset (local) | `production` refuses development JWT/admin secrets. See [`docs/security-hosting-checklist.md`](../docs/security-hosting-checklist.md) |
| `JWT_SECRET` | development default in `.env.example` | Signing key. Production requires 32+ unique characters |
| `ADMIN_PASSWORD` | development default in `.env.example` | Bootstrap password. Production requires 12+ unique characters |
| `JWT_EXPIRY_HOURS` | `876000` local | Production default 24; allowed 1–168 |
| `USERS_PANEL_BASE_URL` | n/a on Dorph itself | Other apps point this **at** Dorph `:9090` |

Relative `./data/...` paths are cwd-relative.

## API auth

Every method on `/api/tran/*`, `/api/forms/*`, `/api/knowledge/*`, and `/api/graph/*` needs a Dorph JWT, including lists, details, downloads, and `GET /api/graph/health`. Research create and publish are in that set. Chat and admin need a Dorph JWT as well. `X-User-ID`, `X-User-Role`, and `X-User-Email` do not authenticate and do not override the token. DorphNotes (`/dorphdata`) sends a signed-out browser to login and back. No new environment variable. Local login is unchanged.

Published pages are an allowlist, not the whole `/api/tran/public/` prefix. With no session, only `GET` and `HEAD` of a record whose published slug is set:

- `/api/tran/public/big-notes/:slug`
- `/api/tran/public/timelines/:slug`
- `/api/tran/public/research/:slug`

Those three routes are the only anonymous data reads on this API. The SPA sends `Authorization: Bearer` from the Dorph cookie when the user is signed in. Details: [`docs/agents/01-auth-flow.md`](../docs/agents/01-auth-flow.md).

## Agent lessons

Significant chats distill one lesson per user and session into SQLite `agent_lesson`. Prompts and `GET /api/skills` include only the current user's enabled lessons. Callers need a verified Dorph bearer token. A client `X-User-ID` header does not authenticate these routes:

- `GET /api/agent-lessons` → `{ "lessons": [...], "total": N }`
- `PATCH /api/agent-lessons/:id` with `{ "enabled": true|false }`
- `DELETE /api/agent-lessons/:id` → `{ "ok": true }`

Another user's lesson is 404. PATCH accepts only `enabled`. Rows that existed before ownership are enabled by default. The ownership claim runs once: a single `plat_users` account at that decision receives the unowned rows, and several accounts leave them unowned even if only one account remains later. If that account already has a lesson for the same session, the claim keeps it and deletes the conflicting legacy row. Details: [`docs/agents/03-dorph.md`](../docs/agents/03-dorph.md).

## Swagger

http://localhost:9090/swagger/index.html

## MCP

`cmd/dorph-mcp` is a local stdio MCP server. Its tools include `whoami`, `list_my_tasks`, `get_task`, `create_note`, and `note_grill`, plus create, list, and get for the other Dorph modules. MCP Apps panels are `ui://dorph/notes` and `ui://dorph/grill`. It does not open Badger, so it can run beside this API. List and get read `TRAN_SQLITE_PATH` read-only. `create_note` writes a Notes & TODOs row on that same file. `note_grill` drafts a body and does not insert a row. The human UI is http://localhost:3031/. HTTP `/ai/mcp-tools` catalogs are not MCP. See [`docs/agents/14-dorph-mcp.md`](../docs/agents/14-dorph-mcp.md).
