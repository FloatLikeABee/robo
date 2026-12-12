# Design

## Context

See proposal.md. Dorph already opens DorphNotes and Pewdysseus in a large shell modal. Notable v1.5.1 is an Electron app: `src/main` talks to the disk, `src/renderer` is the React notebook. Current `master` has no `src/`.

## Goals / Non-Goals

**Goals:**

- Frame the v1.5.1 notebook in the existing shell modal.
- Keep notes as files under `./data/notable`.
- Recolor with the existing Graphite Aurora tokens.

**Non-Goals:**

- A new visual world, PRODUCT.md, or the other Dorph appearance themes.
- Replacing DorphNotes, agent notes, or the note pool.
- Packaging the current notable.app binary.
- An Electron window as the thing the operator sees.

## Decisions

### 1. Pin v1.5.1, AGPL sibling

Add `notable/` as a git submodule at tag `v1.5.1`. Keep `LICENSE`. Do not import it from the Go module.

Alternative: v1.3.0 under MIT. Rejected. It is an older notebook, and this repo already keeps an AGPL sibling (Pewdysseus) outside the Go binary. Alternative: the current app. Rejected. There is no source.

### 2. Serve the renderer, do not launch Electron

The modal iframes `http://<page-host>:7021`. A small local server, started by `start-all.sh`, serves the renderer and reads and writes only under `./data/notable`. Electron dialog and window calls are dropped or replaced by that directory. The Dorph frame does the hostname swap already used for Pewdysseus (`localhost` / `127.0.0.1` / `::1`) and does not append `userspanel_token`.

Alternative: `electron .` beside the stack. Rejected. The operator would get a second OS window, which is not the shell modal. Alternative: rebuild the notebook inside DorphNotes. Rejected. That drops the pinned editor, tags, and preview the adaptation is for.

### 3. Theme by override, not a rewrite

After the upstream stylesheet, one override sets background `#11151B`, accent `#65D6C4`, and highlight `#83B9FF`, and sets the document title to Notable. Leave upstream fonts alone.

### 4. Failure stays in the modal

If port 7021 does not answer, the modal shows a dark failure that names `./start-all.sh start notable`. The rest of `start-all.sh` still starts.

## Risks / Trade-offs

- [v1.5.1 does not build on the current Node] → Use a Node the tag still compiles with. Do not upgrade its dependencies to force a build.
- [A renderer call needs Electron and has no file equivalent] → Leave that control unavailable and say so. Do not shell out to Electron to finish it.
- [`./data/notable` is local disk] → Same rule as the rest of `./data`. This change does not add a Render disk.
- [AGPL on a networked UI] → The tree stays a sibling with its license. It is not copied into the Go server.

## Migration Plan

New module. No note migration. Rollback is to stop the Notable process and remove the header entry. Existing Dorph notes are untouched.

## Open Questions

None. The list of Electron calls is discovered in the first implementation task and does not change the pin, the modal, or the file directory.
