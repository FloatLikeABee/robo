# Tasks

## 1. Page layout

- [x] 1.1 Make the grill page a full-height column with a scrolling thread and a bottom composer, a 128px answer box with `resize: none`, and at least 16px between that box and Skip, Enough, and Next, and verify a test that `app.html` sets `resize: none`, a 16px gap before the button row, and `overflow: auto` on the thread
- [x] 1.2 Remove the radial gradient, the violet and mint accents, and the uppercase turn label, give suggestion and question cards the same `#111827` card and `#38bdf8` border, and hide the page "AI assist" heading when the host surface is the SPA, and verify a test that the HTML has no `radial-gradient`, no `#a78bfa`, and no `#34d399`, and that the SPA path hides the page heading

## 2. Dialog chrome

- [x] 2.1 Color the dialog title with the page ink and keep Cancel and Use this on the page accent, with the iframe filling the dialog content, and verify the GrillModal test that the title is not `primary.main` and the paper stays at least 70vh

## 3. Check

- [x] 3.1 Run `go test ./grill/` from `dorph/`, the GrillModal frontend test, and `openspec validate notes-assist-panel --strict`, and verify all three succeed

## Workflow follow-up

- Implement with `/opsx-apply`. Archive only after that work is in and reviewed.
