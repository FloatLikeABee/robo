# Tasks

## 1. Shared mark model and iframe paint

- [x] 1.1 Extend `readingAnnotations` in dorph and formx with `createSticky`, drag bounds helpers, and `kind: 'sticky'` persistence; verify unit tests in `readingAnnotations.test.js` / `.test.ts` cover create and position fields.
- [x] 1.2 Extend `darkPreviewSrcDoc` sticky layer: render 200×200 boxes, header drag, `postMessage` save; verify `darkPreviewSrcDoc.test.js` asserts sticky markup injection.

## 2. Dorph HtmlStickyWorkspace modal

- [x] 2.1 Add `HtmlStickyWorkspace` (Dialog + toolbar + `AnnotatedHtmlFrame` or dedicated iframe props); verify Storybook-less smoke: component renders with mock html.
- [x] 2.2 Wire **Open workspace** on `BigNotes.js` HTML tab (rendered html, surface `story`); verify manual: button opens modal for a story with HTML.
- [x] 2.3 Wire Timelines (`timeline`), Research (`research`), CaseTasks (`case-task-html`); verify `caseTaskViewDocs` HTML still loads in modal.

## 3. Event Logs Study Notes

- [x] 3.1 Remove line gutter, `lineNumberAt` comment flow, and margin `ann-note` chips from `StudyNotebook.tsx`; verify `StudyNotebook` no longer references `gutterNumbersFromLineRects` in UI.
- [x] 3.2 Add **Open HTML workspace** using note `body` and surface `study-note`; verify `readingAnnotations.test.ts` sticky round-trip via API mock.
- [x] 3.3 Client migration: map legacy `kind: 'comment'` with `line` to default-position stickies on first workspace open; verify unit test for migration helper.

## 4. Integration and docs

- [x] 4.1 Run `npm test` in `dorph/frontend` and `formx/frontend` for reading annotation suites; verify green.
- [x] 4.2 Add operator note to `docs/agents/03-dorph.md` (one paragraph: HTML workspace sticky notes); verify file mentions modal entry on HTML tabs and Study Notes.