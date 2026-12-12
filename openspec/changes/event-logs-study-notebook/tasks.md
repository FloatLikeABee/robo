# Tasks

## 1. Operator Event Logs chrome

- [x] 1.1 Retint signed-in Event Logs primaries, skeletons, and dark scrollbars to aurora tokens (`#11151B` / `#65D6C4` / `#83B9FF`). Leave `/f/:slug`, `/events-info/submit`, and public submit-card violet as they are. Verify `EventsInfo.tsx` operator Import is not `bg-violet-600`, `PublicForm.tsx` still contains `#8b5cf6`, and Events & Info search / Import / add still work in the browser.

## 2. Notebook data and auth

- [x] 2.1 Stash the Dorph user id from `GET /api/auth/user` on the Event Logs gin context. Ignore `X-User-ID`. Verify a handler test rejects an unauthenticated study-notebook list with 401 and does not honor a spoofed identity header.
- [x] 2.2 Add Badger notebook and note records (owner, timestamps, pin) plus CRUD, default "My notebook", and title/body search under `/api/v1/study-notebooks`. Verify Go tests cover create/list/rename/delete, foreign id as not-found with no body, search hits own notes only, and pin/recents ordering.

## 3. Study Notebook writing UI

- [x] 3.1 Add a Study Notebook header tab beside Events & Info (`/study-notebook`), English labels, sidebar (notebooks, search, favorites, recents, create), Quill canvas, and debounced autosave with Saved / Saving / Save failed. Do not add an Info Sheets tab or a DorphNotes embed. Verify the tab is in `Layout.tsx`, `/survey-bot` still redirects to `/events-info`, a note survives reload after autosave, and a failed save keeps the editor text.

## 4. Assist and research panel

- [x] 4.1 Add a collapsible note-side AI panel, `POST .../notes/:id/assist` and `POST .../notes/:id/research` (reuse `webresearch.Gather`), persist sources on the thread, and insert/replace/discard that never PATCHes until the operator confirms. Verify a Go test stores title+URL sources, a failed research leaves the note body unchanged, insert keeps prior user HTML, and the panel can close so the editor stays the main surface.

## Workflow follow-up

- Archive the change after review with `/opsx:archive`.
