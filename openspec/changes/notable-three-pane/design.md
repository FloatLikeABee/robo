# Design

## Context

See proposal.md. `scripts/notable_serve.py` serves `notable/src/renderer/index.html`, which is an empty three-column skeleton, and injects a name field plus a textarea. The real v1.5.1 UI is a React app bound to Electron (`src/renderer/containers/main`). Tutorial notes already live at `notable/resources/tutorial/notes/`.

## Goals / Non-Goals

**Goals:**

- Fill the three columns the way the official notebook does: sidebar, search and titles, rendered note.
- Stay on Graphite Aurora.

**Non-Goals:**

- Compiling or launching Electron.
- Monaco, Mermaid, KaTeX, attachments, or the share button.
- Copying the official light canvas.

## Decisions

### 1. Rebuild the three panes in the served page

Keep serving the v1.5.1 shell so the columns stay the upstream layout, and replace the stub script with sidebar, search, list, and a rendered main pane. Tags and notebooks are read from each note's metadata (`tags`, with a `Notebooks` prefix as in `notable/src/renderer/utils/tags.ts`).

Alternative: build `electron-webpack` and iframe the real renderer. Rejected. That app imports Electron in the sidebar, list, and editor, and this repo already could not treat that as a browser page.

### 2. Preview by default, source on edit

The main pane shows rendered markdown. Edit reveals a textarea. Save writes the file and returns to the rendered note. Delete removes that file. Favorite and pin are metadata flags on the file, shown in the list, not separate Electron dialogs.

### 3. Seed the tutorial once

If `./data/notable` has no `.md` files, copy `notable/resources/tutorial/notes/` into it and open Welcome to Notable. Do not copy again once any note exists.

## Risks / Trade-offs

- [Rendered markdown is a subset of Notable's preview] → Headings, lists, links, and paragraphs are enough for the tutorial. Fenced diagrams stay as text.
- [The left sidebar in the shell is empty today] → The new script fills it. The middle and main columns keep the shell's headers.

## Migration Plan

No Dorph note migration. An empty `./data/notable` gains the tutorial files. A directory that already has notes is left as it is.

## Open Questions

None.
