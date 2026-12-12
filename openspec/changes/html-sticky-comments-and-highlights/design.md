# Design

## Context

See proposal.md for why. DorphNotes shows generated HTML inside `srcDoc` iframes (timelines, stories, research, and the case-task HTML view), wrapped by `withDarkPreviewSrcDoc`. Study Notes is a Quill editor in Event Logs. Events & Info detail is markdown rendered by `MarkdownDetailView`. Those frames and editors are the surfaces. Stick-note cards and chat markdown are not.

Product UI stays dark. Highlight and comment chrome uses the existing sans stack and the dark page (`#11151B` / `#E5EDF5`). Comments must not be clipped by `overflow: hidden` on a card, so they are positioned inside the scrolling document, not in a parent that clips them.

## Goals / Non-Goals

**Goals:**

- One annotation model for highlights and sticky comments, used on the three surfaces.
- Twelve translucent highlight colors, which is more than the required ten.
- Study Notes line numbers that track visual lines.
- Annotations survive reload and stay private.

**Non-Goals:**

- Comments on stick-note cards, chat, or the email composer.
- Writing marks into stored HTML or into the public published page.
- Shared or multi-user threads. Each operator sees only their own marks.
- A new shared npm package. Dorph and Event Logs each get a small copy of the same host.

## Decisions

### Annotations sit beside the document

Store a list of marks per operator and record. A mark is `{id, kind: highlight|comment, color, quote, prefix, suffix, line, text}`. `quote` is the exact selected string. `prefix` and `suffix` are short neighboring text so the range can be found again. `line` is set only for Study Notes. `text` is the comment body and is empty for a bare highlight.

Alternative: inject `<mark>` tags into stored HTML. Rejected, because regeneration and public publish would either wipe the notes or leak them.

If the quote no longer matches, show the comment in an "unanchored" list under the document. Do not drop it.

### Twelve translucent colors

Palette ids, used as the highlight background at 32% opacity and as the comment panel at 18% opacity with a 1px border at 55%:

| id | hex |
|---|---|
| mint | #65D6C4 |
| blue | #83B9FF |
| green | #55C99A |
| amber | #E6C07B |
| coral | #F0A08A |
| violet | #C4B5FD |
| pink | #F9A8D4 |
| sky | #7DD3FC |
| lime | #BEF264 |
| orange | #FDBA74 |
| rose | #FDA4AF |
| teal | #2DD4BF |

Text on a highlight stays `#E5EDF5`. The comment panel is `position: absolute` in the document margin, with a 2px connector to the anchor, and scrolls with the document. It is not `position: fixed`.

### Iframe previews get the host injected

`withDarkPreviewSrcDoc` gains an optional annotations payload and a small script. On load, the script wraps matching quotes in `<mark data-ann="id">` and places the comment panel in the document. Selection uses `window.getSelection()` inside the frame. Saves go to `parent.postMessage`. The parent, which already holds the Dorph JWT, writes the API. The iframe is not sandboxed, so it stays same-origin with the parent. Do not add a `sandbox` attribute.

Alternative: draw comments in the parent from iframe rectangles. Rejected, because scroll sync across the frame is brittle.

### Study Notes numbers visual lines

A gutter beside the Quill root lists one number per visual line. After each Quill text change and on scroll, measure line boxes from the editor's client rects (a range per wrapped line), not one number per paragraph. The gutter scrolls with the editor. A comment may target the selected words or the line number under the caret. Line-number comments set `line` and may have an empty `quote`.

### Events & Info uses the same host on rendered HTML

`MarkdownDetailView` already produces HTML. Wrap that output in the annotation host in the page, not inside the markdown string. The event id is the record id.

### Two private stores

- Dorph: SQLite table `reading_annotation` (`owner_key`, `surface`, `record_id`, `marks_json`). Surfaces: `timeline`, `story`, `research`, `case-task-html`. Routes under `/api/tran/reading-annotations`, JWT required, filtered by owner.
- Event Logs: Badger keys `ann:{userID}:{surface}:{recordID}` for `study-note` and `event-info`, same mark shape, existing study-notebook auth.

No public route reads these keys.

### Delete rules

Deleting a highlight deletes the comment whose anchor is that highlight. Deleting a comment clears `text` and removes the panel. The highlight mark remains.

## Risks / Trade-offs

- [Quote anchors break when HTML is regenerated] → Keep the mark and show it as unanchored instead of deleting it.
- [Visual line measurement is wrong while Quill is updating] → Re-measure on `text-change` and on editor scroll, not on a timer.
- [Comment panels cover neighboring text on a narrow pane] → Place the panel in the right margin and let the preview grow a right padding. On a width under 600px, stack the panel under the line instead of beside it.
- [srcdoc script is a bug if it ever loads untrusted HTML with its own scripts] → The injected host does not `eval` document content. Existing previews already render operator-generated HTML in an unsandboxed frame. This change does not widen that.

## Migration Plan

New table and new Badger keys. No backfill. Rollback is to stop injecting the host and ignore the stored marks. Stored documents are unchanged, so rollback does not rewrite HTML.

## Open Questions

None. Palette size, privacy, and which surfaces are in scope are settled above.
