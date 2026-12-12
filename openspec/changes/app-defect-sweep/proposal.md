# Proposal

## Why

A pass across the running stack found two defects with a concrete failure, not a style opinion. Pewdysseus research and document vectors do not start, and Dorph timeline failures return the database driver's text to the browser. Rewriting every module in one change would hide those and invent work that was not shown.

## What Changes

- Start Pewdysseus's Chroma store with the Pewdysseus process when Docker is available, on `127.0.0.1:8100`. If Docker is missing, Pewdysseus still starts. The rest of `./start-all.sh` does not wait on Docker.
- Timeline list and save responses stop putting `err.Error()` in the JSON body. The client gets a fixed sentence. The driver text stays in the server log.
- Leave the other modules alone in this change. The email toolbar alignment and the Pewdysseus login cookie are already fixed in the working tree.

## Capabilities

### New Capabilities

- `pewdysseus-vector-store`: Pewdysseus can reach a local Chroma store when Docker is available, and still boots when it is not.
- `dorph-timeline-error-text`: Timeline API errors shown to the operator do not include the database driver message.

### Modified Capabilities

- None.

## Impact

- `start-all.sh` Pewdysseus start, `pewdysseus/docker-compose.yml` Chroma service.
- `dorph/handlers/tran_timelines.go` error JSON.
- Not read line by line, and not in this change: Event Logs, Content Maker, Project, Data Access, DorphTools, DorphUtils, and the rest of the Dorph handlers that also return `err.Error()` (about 250 call sites). Those stay a later pass.
