# Tasks

## 1. Chroma with Pewdysseus

- [x] 1.1 From `start-all.sh`, when starting Pewdysseus, run `docker compose up -d chromadb` in `pewdysseus/` if `docker` is on the path. If it is not, print that vector search is off and continue. Verify a source test or `./start-all.sh` comment shows both the compose command and the missing-docker warning, and that `ALL_SERVICES` still starts Pewdysseus without listing a new required service.

## 2. Timeline error text

- [x] 2.1 In `dorph/handlers/tran_timelines.go`, return `Could not load timelines` for list failures and `Could not save the timeline` for create and update database failures. Log the driver error. Verify a Go test feeds a failing query or store and asserts the JSON `error` is that sentence and does not contain the driver text.

## 3. Check

- [x] 3.1 Run `openspec validate app-defect-sweep --strict` and the new Go test. Verify both exit 0.
