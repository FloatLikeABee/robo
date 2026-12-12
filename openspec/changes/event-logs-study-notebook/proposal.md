# Proposal

## Why

Operator Event Logs still paints purple primaries, scrollbars, and skeletons while the rest of DorphNotes is Obsidian charcoal and aurora mint, so the module looks like a leftover theme. The same shell also has only Events & Info. Operators need a personal writing and research workspace next to that log, not another product and not a restored Info Sheets tab.

## What Changes

- Retint **operator** Event Logs chrome (header, Events & Info actions, operator modals, dark scrollbars) to the same tokens as Dorph AI: page `#11151B`, surface `#191F28`, accent `#65D6C4`, highlight `#83B9FF`, on-accent `#11151B`.
- Leave **public** Event Logs pages as they are (`/f/:slug`, `/events-info/submit`, public submit card, public Info Sheet).
- Add **Study Notebook** as a header sibling of Events & Info inside the Event Logs (formx) SPA. Stay in the existing DorphNotes Event Logs embed. Do not add a third drawer item and do not restore Info Sheets / `/survey-bot`.
- Notebooks and notes are personal, autosaved, searchable, with pin and recents. Notebooks are the only folder. No nested taxonomy.
- Writing uses the already-installed Quill editor (headings, lists, quotes, code, links). AI is a collapsible right panel that never overwrites the note unless the operator inserts.
- Web research reuses `webresearch.Gather` / `POST /api/v1/ai/web-search`. Citations stay on the research turn. Insert is a review step.
- English, dark-only. No new npm. No new Dorph AI Files workspace.

## Capabilities

### New Capabilities

- `event-logs-operator-chrome`: Operator Event Logs UI matches DorphNotes aurora tokens; public respondent pages stay purple.
- `study-notebook`: Personal notebooks and notes as a sibling of Events & Info, with editor, autosave, search, pin, and recents.
- `study-notebook-ai`: Context-aware assist and traceable web research that insert into a note only after review.

### Modified Capabilities

- (none)

## Impact

- `formx/frontend`: `Layout.tsx` nav, `EventsInfo.tsx` operator buttons, `index.css` dark scrollbars, new Study Notebook pages. Public form routes untouched.
- `formx/backend`: Badger repos (same store as Events & Info), `/api/v1/study-notebooks*` CRUD plus separate AI/research routes, Dorph bearer already required.
- DorphNotes embed id `event-logs` and path `/events-info` stay. Study Notebook is `/study-notebook` inside that iframe.
- Reuse `quill`, `dorphai.Client`, `webresearch.Gather`. No TipTap, no Neo4j, no new MySQL.
- Events & Info table behavior and public ingest stay.
