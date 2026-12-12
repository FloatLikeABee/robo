# Proposal

## Why

Operators use HTML mode in DorphNotes (Stories, Timelines, Research, case-task HTML) and HTML study notes in Event Logs, but sticky review is either cramped inside a small iframe or tied to line numbers in the Quill editor. They need a full-screen reading workspace where transparent sticky notes can sit anywhere on the rendered page and stay private beside the document.

## What Changes

- Add **Open HTML workspace** on every DorphNotes **HTML** tab (Stories, Timelines, Research, and case-task HTML): opens a large modal with the rendered document, a toolbar, and draggable sticky notes.
- Sticky notes are **200×200 px** translucent squares with a **drag handle** in a header strip; operators place them at any x/y over the scrolling HTML canvas.
- Toolbar actions at minimum: **Add sticky note**, optional color/tint from the existing annotation palette, **Delete** selected note, and **Close** modal.
- Persist sticky note positions and text per signed-in operator and record via the existing owner-scoped annotation stores (Dorph `reading_annotation`, Event Logs Badger keys). Notes MUST NOT be written into stored HTML or published pages.
- **Study Notes (Event Logs):** replace the line-number gutter and line-anchored comment UI with the same modal workspace when the operator opens HTML study from the note. Remove dependence on visual line numbers for comment placement.
- **BREAKING (UX):** Study Notes no longer show a line-number gutter or line-based comment chips in the editor chrome; review moves to the HTML workspace modal.
- Align in-flight `html-sticky-comments-and-highlights` behavior on these surfaces: inline iframe selection highlights are optional to keep, but free-position sticky notes in the modal become the primary review path named here.

## Capabilities

### New Capabilities

- `html-modal-sticky-notes`: Full-screen HTML workspace modal with toolbar and free-position transparent sticky notes on DorphNotes HTML tabs and Study Notes HTML.

### Modified Capabilities

- None in `openspec/specs/` today. This change introduces the capability above; archiving may later fold or replace the draft `html-reading-annotations` change spec.

## Impact

- **Dorph CRA:** new shared modal component; wire Stories (`BigNotes.js`), `Timelines.js`, `Research.js`, `CaseTasks.js` HTML tabs; refactor or wrap `AnnotatedHtmlFrame` / `darkPreviewSrcDoc` injection for modal host.
- **Event Logs:** `StudyNotebook.tsx`, `readingAnnotations` mark shape (add `x`, `y`, optional `width`/`height`, kind `sticky`), remove gutter/line UI.
- **API:** backward-compatible extension of `marks_json` / Badger mark lists (new fields on marks); no public routes.
- **Tests:** dorph and formx unit tests for mark persistence and positioning; page-level checks that modal opens from HTML tab.