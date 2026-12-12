---
name: verify-dorph
description: Drive an isolated Dorph AI web UI (chat and DorphNotes at a private port) to prove sign-in, chat, stick notes, timelines, and stories. Use when a change needs a real browser pass against Dorph. Do not use it for the shared start-all stack or the other robo apps.
---

# Verify Dorph

Dorph AI is the primary surface in this repo: a React app on a private port, backed by the Go API. Chat lives at `/`. DorphNotes (stick notes, timelines, stories, and the other admin pages) lives at `/dorphdata`.

Other robo apps are out of this skill: DorphUtils `:3040`, Invite Signup `:3051`, AI tools `:3000`/`:8000`, Event Logs `:19909`/`:29909`, Content Maker `:8044`/`:8043`, Project `:5179`/`:9096`, Data Access `:5178`, Pewdysseus `:7011`. Do not start them to prove a Dorph change.

The user's `./start-all.sh` instance is **not** a verification target. It listens on `9090` and `3031` and stores data under each app's `./data/`. Two Dorph instances cannot share those ports or that data. This skill always uses API `http://127.0.0.1:19090` and UI `http://127.0.0.1:13031`, with SQLite and Badger under `.robo-dev/verify-dorph/data`. If either verification port is taken by a process this skill did not start, stop and report that. Do not retarget the shared stack.

Drive `127.0.0.1`, not `localhost`. They are different sites, and a `localhost:3031` cookie belongs to the user's session.

## Launch

From the repo root:

```bash
.cursor/skills/verify-dorph/verify-dorph.sh launch
```

The script builds `dorph` (macOS needs a built binary, not `go run`), starts it with a new data directory, then starts the CRA dev server with `BROWSER=none` and `DORPH_API_PROXY` pointed at the verification API. Do not set `HOST` to an IP address. `HOST=127.0.0.1` makes webpack-dev-server reject `allowedHosts`. Leave `HOST` to the repo-root `.env` (`0.0.0.0`), which is what `npm start` uses. Repo-root `.env` still supplies the admin password and the AI key. The script forces `DORPH_ENV=development` and `DORPH_GRAPH_ENABLED=false` so this instance does not refuse the local admin and does not write to the user's Neo4j.

Ready means both of these, not merely an open socket:

- `GET http://127.0.0.1:19090/health` returns JSON `"status": "healthy"`. The process reaches that only after SQLite schema setup and the bootstrap admin exist. The log line is `Server starting on port 19090`.
- The UI log contains `Compiled successfully` or `Compiled with warnings`, and `GET http://127.0.0.1:13031/login` with `Accept: text/html` returns HTML whose title is `Dorph AI`. A curl without that header is proxied by CRA and is not the page. Existing eslint warnings do not block the page.

`launch` prints `verify-dorph: ok` plus the API URL, UI URL, pids, and data dir. A second `launch` while that instance is healthy prints the same lines and does not start another copy.

First-time frontend deps, if `dorph/frontend/node_modules/.bin/craco` is missing:

```bash
(cd dorph/frontend && npm ci)
```

## Doctor

Run this before driving whenever something looks off:

```bash
.cursor/skills/verify-dorph/verify-dorph.sh doctor
```

It checks, read-only:

- the recorded API and UI pids are alive
- ports `19090` and `13031` are listened on only by those process groups
- the state file still points at `.robo-dev/verify-dorph/data` and those two ports
- `/health` is `healthy`
- `POST /api/auth/login` accepts the same admin identity the server booted (`ADMIN_USERNAME` / `ADMIN_PASSWORD`, else `BOOTSTRAP_ADMIN_USERNAME` / `BOOTSTRAP_ADMIN_PASSWORD`, from the process environment, else the repo-root `.env`, else `dorphadmin` / `admin123`), and `GET /api/auth/me` accepts the token
- the login page title is `Dorph AI`

Doctor prints `login ok user=<username>`. It does not print the password or the token. Exit code `0` is the only pass.

## Drive

There is no Playwright suite for Dorph. Drive the UI with the Cursor browser tools: `browser_navigate`, `browser_lock`, `browser_snapshot`, `browser_click`, `browser_fill`, `browser_take_screenshot`. Take a fresh snapshot before each click or fill, and target the control by role and accessible name. Do not use coordinates or tab order.

Read `.cursor/skills/verify-dorph/features/README.md` first, then the feature file. A proof that walks one entry point does not cover the others listed in that file.

The interface stays English. Do not follow a browser-language or saved-locale switch.

Sign in on the verification origin before any `/dorphdata` page:

1. Open `$UI_URL/login` from `doctor` (`http://127.0.0.1:13031/login`).
2. Fill the textbox named `Username or email`.
3. Fill the textbox named `Password`. Use the password doctor just accepted. Do not copy it into an artifact.
4. Click the button named `Sign in`.
5. The path becomes `/` and the composer shows the placeholder `Type a message or upload image/PDF…`.

DorphNotes opened from the chat header is an iframe. The browser tools cannot see inside it. For notes, timelines, and stories, open the `/dorphdata/...` route directly. Record the header entry as a separate result, not as proof of the page inside the frame.

## Evidence

Write proof under `.cursor/skills/verify-dorph/artifacts/<feature-id>/`. `stop` does not delete that directory.

For each journey record the feature id, the entry point, the action, and the state after the action. UI proof is an accessibility snapshot plus a screenshot that shows the Dorph AI or DorphNotes heading and the result of the action. A saved record also needs a second view after a reload of the same route. Do not prove a save only from a toast.

Stick notes, timeline `Save events`, and sign-in stay inside this instance. Chat send, timeline `Generate`, story `Generate`, and stick-note `Generate` call the configured model provider. Do not fire those to prove the shell. When a journey needs that provider, report it as not driven and name the missing condition. Do not substitute a different path and call it passed.

Mocks are not part of this harness. The disposable database is the real local store.

## Cleanup

```bash
.cursor/skills/verify-dorph/verify-dorph.sh stop
```

`stop` signals only the process groups recorded in `.robo-dev/verify-dorph/state.env`, then deletes `.robo-dev/verify-dorph` (binary, logs, SQLite, Badger). It never signals a process by name, and it never stops listeners on `9090` or `3031`. After `stop`, confirm the artifact files are still in `.cursor/skills/verify-dorph/artifacts/`.

## Helpers

| Command | Effect |
|---------|--------|
| `.cursor/skills/verify-dorph/verify-dorph.sh launch` | Build, start, and wait until doctor would pass |
| `.cursor/skills/verify-dorph/verify-dorph.sh doctor` | Read-only identity check |
| `.cursor/skills/verify-dorph/verify-dorph.sh stop` | Tear down this instance only |

The script is the whole helper. Its usage line is `launch`, `doctor`, or `stop`.
