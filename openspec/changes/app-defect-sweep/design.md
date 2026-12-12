# Design

## Context

See proposal.md. Confirmed from this run, not from a file-by-file read of every module.

Pewdysseus startup logs `VectorRAG init failed: ChromaDB is not reachable at localhost:8100`. The compose file already defines `chromadb` on `127.0.0.1:8100` (`pewdysseus/docker-compose.yml`). `start-all.sh` never starts it. The app still boots.

`dorph/handlers/tran_timelines.go` returns `err.Error()` on list and scan failures (around the list handler at the `Query` error). The same pattern exists in many other handlers. This change only covers timelines.

The email toolbar in Pewdysseus was a stack of `top` nudges (`static/css/04-memory.css` and `15-notes.css`). That alignment is already patched in the working tree. The login cookie failed because the modal used `127.0.0.1` inside a `localhost` page. That is already patched. Neither is reopened here.

## Goals / Non-Goals

**Goals:**

- Chroma comes up with Pewdysseus when Docker exists.
- Timeline clients never see driver text.

**Non-Goals:**

- Editing Event Logs, Content Maker, Project, Data Access, or DorphTools in this change.
- Replacing every `err.Error()` JSON body in the repo.
- A visual redesign.

## Decisions

### 1. Start only the Chroma service

`docker compose up -d chromadb` from `pewdysseus/`, not the whole Odysseus compose stack. The Python process stays the one `start-all.sh` already launches. If `docker` is missing, log a warning and continue.

Alternative: require Docker and fail Pewdysseus. Rejected. The chat and login already work without Chroma.

### 2. Fixed timeline sentences, log the driver

Map database failures on list to `Could not load timelines` and on create/update to `Could not save the timeline`. `log` the `err` value. Do not add an error-wrapper type for the whole server.

## Risks / Trade-offs

- [Docker pull of the pinned Chroma image is large] → First start can be slow. Later starts reuse the image.
- [Chroma port 8100 already taken] → Compose fails, Pewdysseus still starts, warning names the port.
- [Other handlers still leak driver text] → Called out as not in this change.

## Migration Plan

No data migration. Rollback is reverting the launcher lines and the timeline JSON strings.

## Open Questions

None.
