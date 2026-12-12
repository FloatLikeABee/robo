# Design

## Context

See proposal.md for why. Assistants and RAG already load their full catalogs in the Assistants modal. Stick notes, ScholarForge projects, and agent notes do the same. Timelines are a `title` plus `markdown_content` and `html_content`. AI create already asks for JSON, and that JSON is `{title, markdown}` prose. Product chrome is dark-only.

## Goals / Non-Goals

**Goals:**

- Client-side search and paging over lists the screen already loaded.
- One event shape for a new timeline, rendered back to markdown and HTML so publish keeps working.
- Hide Articles without deleting stored profiles.
- Keep theme switching on the chat Appearance control.

**Non-Goals:**

- Server-side pagination.
- A new shared UI package across `bk` and the Dorph CRA app.
- Rewriting ScholarForge's required fields or fixing article create.
- Moving `./data/notable` or replacing the three-pane notebook.
- Changing who can read an agent note.

## Decisions

### 1. Page in the browser

Each screen already has the full list. Filter, then slice. Search resets to page 1. Delete of the last card on a page moves to the previous page.

Alternative: page on the API. Rejected. These lists are small and already fetched. A new query would not change the layout.

### 2. Two page-size rules

Assistants, RAG, and ScholarForge use a small fixed card (about 180 by 148). The page count is how many of those cards fit the region, at least one. A short last page does not grow the cards.

Stick notes are fixed: 4 columns and 20 per page at the desktop notes width, 2 columns and 10 per page at about 390px. Four columns on a phone would make a note untappable.

Agent notes use a modal about 720px wide: 4 columns and 8 cards on desktop, 2 columns and 4 cards at about 390px.

The pager is centered: previous, `current / count`, next. Ends have no disabled-looking extra page.

Alternative: 4 columns and 20 stick notes on every width. Rejected for the phone.

### 3. Timeline events are JSON, markdown is the rendering

Add a nullable `events_json` column on `timeline` with `ALTER TABLE` when it is missing. An event is `{time, detail}`. `time` is either the operator's text or the placeholder `—`.

New saves write `events_json` and regenerate `markdown_content` and `html_content` from the title, description, and events, in order. Publish keeps reading HTML.

Manual create is a form: title, description, and event rows with add, remove, and reorder. A paste of `{title; description; time range - [1. time - detail; ...]}` fills that form and does not save by itself.

AI create changes the model contract from `{title, markdown}` to `{title, description, events: [{time, detail}]}`. The server renders markdown from that object. If the model returns prose, the existing JSON repair stays. If the source text has no time-detail pairs, the server splits it into paragraph details and sets each time to `—`.

Opening an old row with null `events_json` still shows its markdown. The first edit of that row starts from one event whose detail is the old markdown and whose time is `—`, and the operator can split it. Until they save, the stored row is unchanged.

Alternative: only a markdown convention, no column. Rejected. Order and the placeholder would be guessed on every read.

### 4. Documents drawer, not a second route

Remove the Articles tab from the Documents screen. Leave the article API and stored rows. ScholarForge cards use decision 2. The editor is the current ScholarForge form in a right drawer of `min(960px, 100vw)`. New project opens the same drawer empty. Save still requires the fields it requires now, including the 100-word prompt.

### 5. Settings redirect and Notability copy

Remove the User settings drawer item. `/dorphdata/user-settings` redirects to `/dorphdata/case-tasks`. Do not move the name and phone fields. Appearance stays on the chat control and keeps its stored theme id.

The English and Chinese header label, modal title, and close control say Notability. Component file names, the port, and the data directory stay `notable`.

### 6. Agent notes are two dark modals

The card modal replaces the current large split view. The notebook modal sits above it. Escape closes the notebook first. The notebook is dark paper (`#11151B`) with lighter horizontal rules, not a white sheet. The body is the writing. Title, time, and status sit at the top. The list and detail requests stay the ones the current view uses.

Alternative: one modal that swaps the grid for the notebook. Rejected. The request is a second modal, and stacking keeps the page position underneath.

## Risks / Trade-offs

- [AI callers and tests still expect `{title, markdown}`] → Update the prompt, the parser, and the timeline tests in the same change. A model that returns the old shape fails the existing JSON repair instead of being saved as an essay.
- [Old timelines become one placeholder event on first edit] → They stay untouched until save, and the old markdown is the detail the operator splits.
- [Article profiles become unreachable in the UI] → They stay in storage. This change does not repair `customization_manager`.
- [Name and phone have no DorphNotes form] → Username and password remain on DorphUtils Your account. Restoring name and phone is a later change.
- [Two assistants named the same] → Cards still show both. Delete targets the card's id, not the visible name.

## Migration Plan

1. Ship the nullable column add beside the existing timeline table open. Old rows stay null.
2. Ship the UI changes after the API accepts `events_json` on create and update.
3. Rollback is reverting the UI. The extra column can remain. Rows written with events still have markdown and HTML for the old reader.

## Open Questions

None. Page sizes, the phone exception, the dark notebook, and the settings redirect are decided above.
