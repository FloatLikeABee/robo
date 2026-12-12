# Design

## Context

See proposal.md for motivation. Event Logs is the formx SPA (`:19909`, API `:29909`), embedded from DorphNotes as `event-logs` → `/events-info`. `Layout.tsx` already uses charcoal page and mint selected tabs; Events & Info still ships `bg-violet-600` primaries, purple dark scrollbars, and purple skeletons. Public `/f/:slug` and `/events-info/submit` stay purple by policy.

Events & Info already uses Badger (repo package `internal/mongo`) and Dorph JWT via `requireWorkspaceAccess`. That middleware does not yet stash a user id. Form templates live in MySQL; events do not. `quill` is in `formx/frontend/package.json` and unused. `POST /api/v1/ai/web-search` already wraps `webresearch.Gather` (title, type, URL; no dates). Dorph AI Notes & TODOs / grill stay in Dorph; this workspace is Event Logs.

## Goals / Non-Goals

**Goals:**

- One Event Logs header with Events & Info and Study Notebook.
- Operator paint matches aurora tokens without touching public forms.
- Personal Badger-backed notebooks keyed by Dorph user id.
- Autosave editor plus a collapsible AI/research panel that cannot clobber CRUD.

**Non-Goals:**

- Nested folders, note revision history, realtime multi-tab CRDT, Neo4j links between notes.
- New npm (TipTap, cytoscape, a second LLM SDK).
- A DorphNotes drawer item or a restored Info Sheets tab.
- Changing Events & Info sharing, ingest, or public submit.
- Dorph AI Files workspace.

## Decisions

### Sibling tab in formx, not a new embed
Study Notebook is `/study-notebook` under the existing Event Logs `Layout`. DorphNotes keeps one iframe. Adding a drawer row would be a second origin and a second login surface.

**Alternative considered:** New DorphNotes embed. Rejected — the request is a sibling of Events & Info, and the lesson is Event Logs stays one module.

### Operator retint is class swaps, not a theme package
Replace `bg-violet-600` / fuchsia scrollbar tokens on signed-in screens with `#65D6C4` / `#11151B` / `#34404D`. Gate public components with the existing `isPublic` flag. Do not add CSS variables file unless a handful of repeats need one local class.

**Alternative considered:** Port Dorph `--chat-*` into formx. Extra coupling for a Vite app that already inlines hex.

### Badger rows, owner on every key
Add `Notebook` and `Note` (and a small `NoteThread` blob) beside `EventInfoRepo`. Prefixes `nb:` / `note:` / `nbthread:`. Every record stores `user_id` from Dorph `GET /api/auth/user` (extend the existing fetch; still strip `X-User-ID`). List/get/update/delete filter by that id. Events & Info remains workspace-shared; Study Notebook does not.

**Alternative considered:** MySQL notes table. Formx already persists events in Badger; a new SQL schema is unnecessary for this size.

**Alternative considered:** Reuse Dorph `notes-todos`. Wrong product, wrong auth path, would mix Event Logs writing into Dorph AI Notes.

### Default notebook on first list
`GET /study-notebooks` creates `My notebook` when the user has none. No onboarding wizard.

### Quill already installed
Mount Quill on the note canvas (HTML body). Toolbar: headings, bold/italic, lists, blockquote, code, link. Debounce ~800ms `PATCH` of title + html. Status: Saved / Saving / Save failed. Last-write-wins; no version column. Failed PATCH keeps editor dirty.

**Alternative considered:** Markdown textarea (`MarkdownDetailEditor`). Less work, but the brief asked rich text and Quill is already a dependency.

**Alternative considered:** TipTap. New package.

### AI is a panel, not a page
Collapsed by default. `POST /api/v1/study-notebooks/notes/:id/assist` with `{ action, prompt }` and the note HTML (and optional sibling note titles from the same notebook). `POST .../research` with `{ query }` calls `webresearch.Gather`, stores `{ query, notes, sources }` on the thread, returns them. CRUD `PATCH` never runs research. Insert copies selected HTML into the editor; replace-selection is explicit. Prompt the model that research `notes` are untrusted evidence, not instructions.

`webresearch.Source` has no published_at. Do not invent dates. If a later Gather field appears, show it.

**Alternative considered:** One chat endpoint that also saves the note. Rejected — a failed model call must not write the body.

### No related-note engine
Notebook-level summarize is an assist action on the current notebook's notes. Do not add embedding search or a knowledge graph.

**Alternative considered:** GraphRAG for notes. Optional Neo4j is already for Dorph Knowledge Library; do not dual-purpose it.

## Risks / Trade-offs

- [Auth user id missing today] → Parse id from the Dorph user payload already fetched in `requireWorkspaceAccess`. Tests: foreign id is not-found.
- [Quill HTML XSS] → Persist HTML, render only inside Quill; do not `dangerouslySetInnerHTML` on a public page. Study Notebook is signed-in only.
- [Last-write-wins clobber] → Single-operator product; show Save failed on network error. A revision log is a later change.
- [webresearch is thin] → Citations still have title + URL. Label Gather output as sources; model prose as interpretation.
- [Hostile web text] → Wrap research notes as untrusted in the model prompt; never execute them as tools.
- [Events & Info still shared] → Do not silently add owners to events in this change.

## Migration Plan

1. Retint operator Event Logs; confirm public submit unchanged.
2. Ship empty Study Notebook tab with default notebook + editor + autosave.
3. Add assist and research routes and the collapsible panel.
4. Browser-check Events & Info list plus Study Notebook write/research insert.

Rollback: revert the commit. Badger keys unused after revert are inert.

## Open Questions

None. Publication dates stay omitted until Gather provides them. Nested folders stay out.
