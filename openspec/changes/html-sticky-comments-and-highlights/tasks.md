# Tasks

## 1. Shared mark model and palette

- [x] 1.1 Add a small annotation module in `dorph/frontend/src/lib/readingAnnotations.js` with the twelve color ids from design.md, quote matching (`quote` plus `prefix`/`suffix`), and mark delete rules (deleting a highlight drops its comment; deleting a comment keeps the highlight). Verify with a node test that the palette has 12 entries, each highlight alpha is below 0.4, an empty selection produces no mark, and a missing quote is reported as unanchored rather than dropped.
- [x] 1.2 Copy that module into `formx/frontend/src/lib/readingAnnotations.ts` with the same palette and rules. Verify the formx test asserts the same 12 ids and the same delete rules.

## 2. Dorph private store

- [x] 2.1 Add SQLite table `reading_annotation` (`owner_key`, `surface`, `record_id`, `marks_json`) and `GET`/`PUT /api/tran/reading-annotations` that read and write only the caller's owner key. Verify a Go test that a second owner gets an empty list for the same record, and that the stored HTML column of a timeline is not part of the write.
- [x] 2.2 Reject a missing surface or record id with 400. Verify the Go test.

## 3. DorphNotes HTML previews

- [x] 3.1 Extend `withDarkPreviewSrcDoc` so it can inject the annotation host and a JSON payload, without a `sandbox` attribute. Verify the existing dark-preview test still passes and a new test shows the host script and twelve color classes in the srcDoc when marks are passed, and shows neither when marks are omitted.
- [x] 3.2 Wire timelines, stories, research, and the case-task HTML view to load and save marks for that record through the new API, using `postMessage` from the frame. Verify a frontend test that a highlight message for one timeline id is not sent as another record's id.
- [x] 3.3 Render the translucent comment panel inside the preview document, scrolling with the anchor, and place it under the line when the frame is under 600px wide. Verify a test that the panel class uses a transparent background (rgba or equivalent) and is not `position: fixed`.

## 4. Study Notes

- [x] 4.1 Add Badger keys `ann:{userID}:study-note:{noteID}` and owner-scoped get/put routes on the Event Logs API. Verify a Go test that Bob cannot read Alice's marks.
- [x] 4.2 Add a line-number gutter beside the Quill editor that numbers visual lines and stays aligned on editor scroll. Verify a frontend test that two visual lines produce two gutter numbers, not one number per paragraph.
- [x] 4.3 Add the highlight palette and translucent sticky comments, including a comment whose anchor is a line number. Verify a test that the saved mark has `line` set and the panel is translucent.

## 5. Events & Info

- [x] 5.1 Store event-detail marks at `ann:{userID}:event-info:{eventID}` with the same owner rule. Verify the Go test beside the study-note one.
- [x] 5.2 Wrap the rendered `MarkdownDetailView` output with the annotation host. Verify a frontend test that the highlight control is on the rendered detail and that the stored markdown string does not gain mark tags.

## 6. Public pages stay clean

- [x] 6.1 Confirm publish and public HTML builders do not read `reading_annotation` or the Badger ann keys. Verify a test or a source assertion that `buildTimelineHTML`, `buildResearchHTML`, `buildBigNoteHTML`, and the public event payload path do not reference annotation storage.

## Workflow follow-up

- Archive the change after `/opsx:apply` is implemented and the tests above pass.
