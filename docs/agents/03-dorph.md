# 03 — Dorph AI and DorphNotes

## Overview

**Dorph** is the Go API (`:9090`) plus React CRA UI (`:3031`). It is two products in one SPA:

- **Dorph AI** — system chat and header **Skills**. Chat UI uses the **twilight glass** preset (purple/orange, frosted panels). The agent workspace tabs are **Notes & TODOs** and **Context & Knowledge**. Header **AI tools** opens the AI tools drawer for `bk` (Assistants, RAG, Documents, System). Visual QA: standalone `/` and DorphNotes embedded chat after frontend changes.
- **DorphNotes** — Tasks, Timelines, Big notes, Research, Event Logs, Contents & Data

Deep operator notes: [`dorph/README.md`](../../dorph/README.md).

| | |
|--|--|
| Backend | `dorph/` Go + Gin |
| Frontend | `dorph/frontend/` React 18 (CRA) |
| Ports | API `9090`, UI `3031` |
| Auth | Self-hosted JWT + bcrypt (see `01-auth-flow.md`) |
| Data | SQLite `TRAN_SQLITE_PATH` (`./data/tran.sqlite`) + Badger (`DB_PATH`, entity details) |

This is **not** a Transfinder / school / SQL Server product. DorphNotes UI lives at `/dorphdata` (legacy `/skoolz` and similar paths may redirect).

## Startup (`dorph/main.go`)

1. `pkg/repoenv` + `config.GetConfig()` (root `.env`), then the `DORPH_ENV` startup guard (local defaults still start; `production` refuses weak JWT/admin secrets before listen). See [`docs/security-hosting-checklist.md`](../security-hosting-checklist.md).
2. Badger + in-memory cache
3. DorphAI client from `DORPH_AI_API_KEY` (optional **dual-model** agent: `DORPH_AI_ORCHESTRATOR_PROVIDER=nvidia` with `NVIDIA_API_KEY` for the tool loop; `DORPH_AI_COORDINATOR_PROVIDER=siliconflow` with `SILICONFLOW_*` for coordinator/memory distill — see repo-root `.env.example`)
4. SQLite Tran store (`TRAN_SQLITE_PATH`) including `plat_users` (production also checks stored admin passwords)
5. Gin: CORS, `AuthzMiddleware`, Swagger, API, static SPA
6. Listen on `PORT` (default `9090`)

On macOS, `start-all.sh` **builds** the binary before run (Badger `LC_UUID`).

## DorphNotes nav

Drawer order in `AppDrawer.js` (base `/dorphdata`):

| Label | Route |
|-------|--------|
| Tasks | `/dorphdata/case-tasks` |
| Timelines | `/dorphdata/timelines` |
| Big notes | `/dorphdata/big-notes` |
| Research | `/dorphdata/research` |
| Event Logs | `/dorphdata/event-logs` |
| Contents & Data | `/dorphdata/contents-data` |
| Documents | `/dorphdata/documents` |

Documents is Articles and ScholarForge. Chapter generation, thesis compose, review, revise, and PDF export call the bk document APIs (`/articles` and `/scholar-forge`). These are the drawer items, not a claim that no other `/dorphdata` route exists. `/dorphdata/generic-data` and `/dorphdata/content-maker` redirect into Contents & Data (`?tab=publish` for the HTML publisher). `/dorphdata/settings` and `/dorphdata/configuration` redirect to `/dorphdata/contents-data`.

Case tasks require `start_at` / `end_at`. Do not add Dorph AI / Notes header shortcuts on the DorphNotes chrome; chat is the Dorph AI SPA.

**HTML workspace (sticky notes):** On Stories, Timelines, Research, and case-task **HTML** tabs, **Open workspace** launches a full-screen modal over the rendered HTML. The toolbar adds 200×200 translucent sticky notes with a drag header; positions and text persist per operator via `reading_annotation` and never enter stored or published HTML. Event Logs **Study Notes** use the same workspace (**Open HTML workspace** on a note); line-number comments in the editor were removed in favor of free-position stickies.

## Research

Research is the DorphNotes module at `/dorphdata/research`. A new job runs five verified online rounds. Optional reference files are `.txt`, `.pdf`, `.csv`, and `.json`.

Publish a finished job with `POST /api/tran/research/:id/publish`. That write requires a Dorph JWT. The stored public path is served as HTML by `GET /api/tran/public/research/:slug`, which is on the no-session allowlist. In dev, `dorph/frontend` proxies `/api` to `:9090`, so a published link opened from the Research page on `:3031` reaches that handler. The same URL on the API origin (`http://localhost:9090`) serves the HTML directly.

## Invite Signup

New accounts are provisioned in [Invite Signup](../../invite-signup/) (`invite-signup/`), not from a DorphNotes Users page. Dev UI: `http://localhost:3051`. Launcher service: `invite-signup-ui` (UI only; no API process and no `start-all.sh` alias). Start it with `./start-all.sh start invite-signup-ui` after `dorph-api` is up. The Vite app proxies `/api` to `:9090`. Without the launcher: `cd invite-signup/frontend && npm run build`.

- `/redeem` is unauthenticated. It submits `POST /api/invite/redeem` and shows the new username and password once.
- `/admin` signs in with a Dorph admin account (`POST /api/auth/login`, then `GET /api/auth/me`) and creates codes with `POST /api/admin/invite-codes`.

The signed-in user changes their own username or password in DorphUtils **Your account** (`PATCH /api/auth/me`). The bootstrap admin in the root README is unchanged.

## Important API groups

| Prefix | Purpose |
|--------|---------|
| `/api/auth` | Login, me, user, permissions. `PATCH /api/auth/me` updates the caller's own username and password |
| `/api/admin/users` | Admin user CRUD API. There is no DorphNotes Users page |
| `/api/admin/invite-codes` | List and create invitation codes for Invite Signup |
| `/api/invite/redeem` | Redeem one code into a new `plat_users` row |
| `/api/chat` | Dorph AI sessions and messages |
| `/api/tran/*` | DorphNotes entities (tasks, timelines, research, generic data, …) |
| `/api/forms/*`, `/api/knowledge/*`, `/api/graph/*` | Quick sheets, knowledge files, graph search/health |
| `/api/skills` | Skills catalog / markdown upload. Also embeds up to 8 **enabled** agent lessons for the caller |
| `/api/agent-lessons` | Caller-owned session lessons (list, enable/disable, delete) |

## Agent lessons

After a significant Dorph AI session, distillation stores one lesson in SQLite `agent_lesson` (`dorph/db/agent_lesson.go`, harvest in `dorph/handlers/agent_lesson.go`). Lessons are **per user** (`owner_user_id`). Chat prompts (`buildAgentLessonsContext`) and the Skills catalog include only that user's **enabled** lessons. The Settings UI should call these routes with the same Dorph bearer token as `/api/auth/me`. A client-supplied `X-User-ID` is not a lesson identity: the lesson routes return 401, and prompts and the Skills `lessons` array stay empty.

| Method | Path | Body | Result |
|--------|------|------|--------|
| `GET` | `/api/agent-lessons` | | `{ "lessons": [ ... ], "total": N }` — every lesson the caller owns, including disabled |
| `PATCH` | `/api/agent-lessons/:id` | `{ "enabled": true }` or `{ "enabled": false }` | the updated lesson |
| `DELETE` | `/api/agent-lessons/:id` | | `{ "ok": true }` |

A missing lesson and another user's lesson both return **404** `{ "error": "lesson not found" }` so callers cannot tell those cases apart. `enabled` is required on PATCH (400 if omitted). Any other JSON field on PATCH is 400 and the lesson is unchanged. Disabling or deleting a lesson changes the management-chat exact-query cache key, which is the bearer user plus a fingerprint of that user's enabled lessons. A client `X-User-ID` does not read that cache. `auth_user_id` is not a lesson identity: after #22 the middleware still copies an unverified `X-User-ID` into it when no bearer was checked.

Lesson object fields: `id`, `trigger`, `rule`, `source_session_id`, `created_at`, `enabled`, `owner_user_id`.

**Existing rows.** Lessons written before this ownership column were global. Migration (`migrateAgentLessonColumns` in `dorph/db/sqlite_schema.go`, same idempotent `ADD COLUMN` path as other SQLite columns) adds `enabled INTEGER NOT NULL DEFAULT 1` so existing rows stay enabled, and `owner_user_id TEXT NOT NULL DEFAULT ''`. `ensureTranSQLiteSchema` creates `plat_users` before this backfill, including on a brand-new database. The claim is one-shot, recorded in `agent_lesson_owner_backfill`. While that table has no decision and there are zero accounts, rows stay unowned so a later start can still claim them (bootstrap admin is created after the first schema pass). The first start that sees exactly one account assigns the unowned rows that exist then. If that account already has a lesson for the same source session, the claim keeps that lesson, deletes the conflicting unowned row, and still starts. A claim error is logged and does not stop startup. The first start that sees more than one account records a decision and leaves them unowned forever, including if the database later drops to one account. If `plat_users` is missing (a partial SQLite file), the owner backfill is skipped, no decision is recorded, and startup continues. Unowned rows are not listed, injected, updated, or deleted. New lessons store the chatting user's bearer subject. Uniqueness is `(owner_user_id, source_session_id)`, so each user can have their own lesson for the shared `"default"` session id. A request with no bearer is 401 even when SQLite is unavailable; a bearer that cannot be checked because the store is down is 503.

Every method on `/api/tran/*`, `/api/forms/*`, `/api/knowledge/*`, and `/api/graph/*` requires a Dorph JWT, including `GET` and `HEAD`. Chat (`/api/chat`) and admin (`/api/admin`) require one too. `X-User-ID` / `X-User-Role` are not a session and are not a fallback. Opening `/dorphdata` without a session sends the browser to `/login` and back to that path after sign-in. Published HTML is a separate allowlist (GET and HEAD of one slug, and only when that record's published slug is set):

- `GET /api/tran/public/big-notes/:slug`
- `GET /api/tran/public/timelines/:slug`
- `GET /api/tran/public/research/:slug`

See [`01-auth-flow.md`](01-auth-flow.md).

## Auth hub

Other apps point `USERS_PANEL_BASE_URL` at this API. Admin bootstrap: `EnsureBootstrapAdmin` in SQLite `plat_users`.

## Optional GraphRAG

Knowledge / Neo4j is optional. See [`docs/DORPH_GRAPH_OPS.md`](../DORPH_GRAPH_OPS.md).

## Local MCP

`dorph-mcp` (`dorph/cmd/dorph-mcp`) is a stdio Model Context Protocol server. HTTP paths such as `/ai/mcp-tools` are Dorph AI tool catalogs, not MCP. Build, env, and client config: [`14-dorph-mcp.md`](14-dorph-mcp.md).
