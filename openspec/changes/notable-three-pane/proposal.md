# Proposal

## Why

The Notable modal shows the empty v1.5.1 HTML shell plus a name field and a textarea. The official notebook is three panes: a sidebar (All Notes, Notebooks, Tags), a searchable note list, and a rendered note with an edit control. That is the surface operators expect.

## What Changes

- Replace the stub editor with that three-pane notebook inside the existing modal.
- Keep Graphite Aurora (charcoal `#11151B`, teal `#65D6C4`, ice-blue `#83B9FF`). The official screenshot is a light canvas; this change does not copy that light theme.
- Sidebar lists All Notes, Notebooks, and Tags, each with a count. Notebooks are folders of notes. Tags come from each note's metadata.
- The middle pane has a search field and the note titles for the selected sidebar item.
- The main pane renders the selected note. An edit control switches that pane to the markdown source and back. Save writes the file under `./data/notable`.
- When `./data/notable` has no notes, copy the v1.5.1 tutorial notes in, including Welcome to Notable, so the first open is a list and a rendered note.
- Leave DorphNotes, agent notes, and the note pool alone. Do not launch Electron.

## Capabilities

### New Capabilities

- `notable-layout`: The Notable modal shows the official three-pane notebook, Graphite Aurora, with search, rendered notes, and the tutorial on an empty directory.

### Modified Capabilities

- None.

## Impact

- `scripts/notable_serve.py` and the page it serves. Notes stay markdown files under `./data/notable`.
- No new database. No Dorph JWT. The header modal from `notable-notebook` stays.
