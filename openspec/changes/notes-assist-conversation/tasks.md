# Tasks

## 1. Suggestive turns

- [x] 1.1 Change the grill start and answer path so each model call returns one suggestion and one question, fall back to a sentence that names the title when the suggestion or question is missing or is a greeting, and verify a `dorph/grill` test that a faceless-vlog title yields a non-greeting suggestion plus one question, and that an empty model suggestion still names the title
- [x] 1.2 After a real answer, request the next turn with the transcript when another turn is planned, and on skip advance with a local title sentence and no model call, and verify a test that one answer produces a second model call whose prompt includes that answer, and that skip produces the next turn with the completer call count unchanged

## 2. Thread and Enough

- [x] 2.1 Return settled turns on the grill view and render them in `dorph/grill/app.html` above the current suggestion, question, and answer box, keeping Skip, Enough, and Next on every question turn, and verify a grill test that the second view still contains the first suggestion, question, and answer, plus a test that `app.html` renders `thread` and does not paint only the latest question
- [x] 2.2 Build the draft on Enough from the title, context, shown suggestions, and answers, including Enough before any answer, and keep the currency and place grounding, and verify a test that Enough with no answer calls the model once more and the write prompt contains the suggestion, and that a `$30,000` rewrite of `30k RMB` is still discarded

## 3. Tall dialog

- [x] 3.1 Make `GrillModal` at least 70vh tall with the iframe filling that area, and make the grill page scroll the thread inside the page, and verify a frontend test that the dialog paper is at least 70vh and the iframe is not a fixed 280px single-question frame

## 4. Check

- [x] 4.1 Run `go test ./grill/` from `dorph/` and the Notes & TODOs grill frontend test, and run `openspec validate notes-assist-conversation --strict`, and verify all three succeed

## Workflow follow-up

- Implement with `/opsx-apply`. Archive only after that work is in and reviewed.
