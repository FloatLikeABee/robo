# Proposal

## Why

Operators read generated HTML and notes in DorphNotes, Study Notes, and Events & Info, but they cannot mark a word or leave a note on a line. Review stays outside the document. This change adds that markup on the reading surface, without rewriting the document or publishing private notes.

## What Changes

- Add word and line highlighting on HTML reading surfaces in DorphNotes, with at least 10 distinct colors. Highlight fills stay translucent so the text remains readable.
- Add sticky comments anchored to a highlighted word range or a line. The comment chip is transparent (a tinted translucent panel, not an opaque card) and stays attached to its anchor while the document scrolls.
- Apply the same highlight and comment behavior to Study Notes and to the Events & Info detail view.
- Show line numbers on Study Notes, and let a comment target a line number as well as a word range.
- Store annotations beside the document, keyed to the signed-in operator and the record. Do not write comment or highlight markup into stored HTML, and do not include annotations in a public published page.

## Capabilities

### New Capabilities

- `html-reading-annotations`: Operator highlights and sticky comments on HTML and rendered-note surfaces, including Study Notes line numbers and the rule that annotations stay off public pages.

### Modified Capabilities

- None. Generated-document theme, html-anything injection, and published-record visibility stay as they are. Public pages remain free of operator annotations by keeping annotations out of stored and published HTML.

## Impact

- DorphNotes HTML previews that load `html_content` in an iframe (`srcDoc`): timelines, stories, research, and the case-task HTML view. The annotation layer has to live in that preview document, because the parent page cannot select text inside the frame.
- Study Notes (`formx` Quill editor): line-number gutter plus the same highlight and comment controls.
- Events & Info detail (`MarkdownDetailView`): the rendered detail, not the raw markdown string, gets the same controls.
- New owner-scoped annotation storage on the Dorph API for DorphNotes records, and on the Event Logs API for study notes and events. No new public route.
- No change to stick-note cards, chat markdown, or email sending. Those are not the HTML reading surfaces named here.
