# Design

## Context

See proposal.md. DorphNotes already renders HTML in `AnnotatedHtmlFrame` (`srcDoc` + `withDarkPreviewSrcDoc`) and persists quote-anchored marks on some tabs. Study Notes (`formx`) stores Quill HTML and uses `readingAnnotations` with a line gutter and `lineNumberAt` placement. HTML tabs differ: Stories show **source** on the HTML tab; Timelines/Research/Case tasks show **rendered iframe** on HTML tab.

## Goals / Non-Goals

**Goals:**

- One reusable **HtmlStickyWorkspace** modal (MUI Dialog fullScreen or `maxWidth="xl"` + near-full viewport height) shared by Dorph and Event Logs.
- Sticky marks: `kind: 'sticky'`, fixed default `width: 200`, `height: 200`, `x`/`y` in pixels relative to the scroll container’s content origin, `text`, `color` from existing `PALETTE`.
- Drag via header only; body is a `contenteditable` or `<textarea>` for note text.
- Reuse existing GET/PUT annotation endpoints; extend mark JSON without a schema migration.

**Non-Goals:**

- Embedding stickies into stored `html_content` or publish payloads.
- Multi-user threads or shared annotations.
- Replacing Quill as the study-note editor body; only the **review** surface moves to the modal.
- Mobile-specific gesture polish beyond usable touch drag on the header.

## Decisions

### Modal host shares one scroll surface

Render HTML inside the modal in a single `position: relative` scroll column (iframe `srcDoc` **or** shadow DOM div). Sticky elements are absolutely positioned siblings in the **parent** scroll layer (not inside the iframe document) if using iframe, use `postMessage` + overlay math — **Rejected** as brittle.

**Chosen:** iframe `srcDoc` with injected layer script (extend `annotationHost` in `darkPreviewSrcDoc.js`) that paints stickies inside the frame document on a `position: absolute` layer sized to `document.documentElement.scrollHeight`, coordinates relative to the document. Parent modal owns toolbar and sends add/move/save via existing `postMessage` / `dorph-ann` channel. Same pattern already used for highlights.

Alternative: render HTML in a div with `dangerouslySetInnerHTML`. Rejected for Dorph generated HTML (scripts, mermaid) that already depend on `srcDoc`.

### Entry: button on HTML tab chrome

Each module’s HTML tab gets a primary button **Open workspace** (or icon + label). Stories HTML tab currently shows raw source — button opens workspace with **rendered** HTML (`selected.html_content`), not the source view. Timelines/Research/Case HTML tabs keep inline preview optional but add the same button in the tab toolbar row.

### Sticky note defaults

On **Add sticky note**: create mark at center of visible viewport (viewport center converted to document Y including `scrollTop`), `x` clamped so the 200px box stays inside content width, `text: ''`, `color: 'amber'`. Header height 28px; `cursor: grab` while dragging.

### Study Notes migration

Remove line gutter, `lineNumberAt` comment path, and margin-positioned `ann-note` chips from `StudyNotebook.tsx`. Add **Open HTML workspace** beside the editor toolbar; workspace HTML is the note `body` wrapped with dark preview shell (no full document required — wrap fragment in minimal html/body). Surface `study-note`, `recordId` = note id.

Existing `kind: 'comment'` with `line` fields: on load, migrate in UI once to `kind: 'sticky'` at `(x: 16, y: line * 24)` stacked — **shortcut: one-time client migration when opening workspace, upgrade when server migration added**.

### Toolbar scope

Modal toolbar: palette swatches (reuse 12 colors), **Add sticky**, **Delete** (deletes focused sticky), **Close**. Drop sticky-only requirement to keep text-selection highlights in modal v1; optional follow-up.

### Persistence shape

```ts
{ id, kind: 'sticky', color, x, y, width: 200, height: 200, text, quote: '', prefix: '', suffix: '', line: null }
```

Filter `marks` on save to persist `sticky` + any legacy highlights the operator still has; Study Notes save drops `line`-only comments from editor path.

## Risks / Trade-offs

- [Sticky under iframe fixed layers] → `z-index: 20` on sticky layer; header `pointer-events: auto`.
- [Tall documents] → layer height = `max(scrollHeight, clientHeight)` on resize/scroll listener.
- [200px box on narrow phone] → allow horizontal scroll on workspace; min modal width 320px.
- [Duplicate UX with Preview tab iframe] → Preview tab unchanged in v1; workspace is superset for review. Later unify tabs.

## Migration Plan

Ship modal + new marks; no API version bump. Operators keep old marks; line comments appear as default-position stickies when opening workspace first time. Rollback: hide button, ignore `sticky` marks in paint script.

## Open Questions

None blocking implementation.