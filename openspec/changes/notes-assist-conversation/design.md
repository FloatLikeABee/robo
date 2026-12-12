# Design

## Context

See proposal.md. Notes & TODOs AI assist is one HTML page, `dorph/grill/app.html`, served to the SPA modal and to the MCP grill app. `renderQuestion` clears `#stage` and paints "Question N of M", one question, and Skip / Enough / Next. `grill.View` returns only the current question. `PlanPrompt` asks for every question in one call, and the session then walks that list with no further model call until the draft. `GrillModal` is a `maxWidth="sm"` dialog whose iframe starts at 280px and grows only up to 900px. The write prompt is required to stay on the interview answers, which leaves Enough with nothing to draft from when the operator has not answered.

## Goals / Non-Goals

**Goals:**

- One interview turn is a suggestion plus one question, and the page shows every turn that already happened.
- Enough drafts from that thread, including the suggestions, with no answers required.
- The SPA dialog is a tall scrolling conversation. The MCP host uses the same page.

**Non-Goals:**

- A free-form chat with its own composer, or more than four turns.
- Changing Use this, Cancel, session ownership, note kinds, or the colour-free draft rules.
- Persisting the interview. It still lives in memory for the process.

## Decisions

### 1. The next turn is a model call, and skip is not

**Choice:** Starting the interview calls the model once and stores one suggestion and one question. Submitting an answer, when another turn is still planned, calls the model once more with the transcript and stores the next suggestion and question. Skip does not call the model. It appends a local turn whose suggestion and question both name the title, then moves on. Enough calls the model once to write. `QuestionCap` still sets the planned count, at most four assistant calls plus one write.

**Why:** A suggestion that never hears the answer is a script. The spec allows one call per assistant turn and forbids a call on skip, so the skipped turn has to be built locally.

**Alternatives:**

- Plan all four suggestions in the first call. That keeps today's two-call budget and ignores each answer until the draft.
- Call the model on skip to invent a better next question. The spec forbids that call.

### 2. The view is the thread

**Choice:** Add `Suggestion` on `Turn`. `View` gains `suggestion` for the current turn and `thread`, an ordered list of settled turns (`suggestion`, `question`, `answer`, `skipped`). The page renders from `thread` plus the current turn every time. It does not keep history only in the DOM.

**Why:** The SPA and the MCP host both render this JSON. A host that asks for state again still shows the conversation. Re-rendering the list is simpler than appending nodes and hoping both hosts do it the same way.

**Alternative:** Append DOM nodes and never send history. A second `tools/call` result would paint only the new question, which is the bug in the screenshot.

### 3. Enough feeds suggestions to the existing writer

**Choice:** The write prompt lists the suggestions and the answers. Suggestions are allowed source text. The existing replacement for a draft that invents a currency, a clock time, or a place still runs, and it may use a suggestion as a source. A turn the operator skipped contributes its local suggestion, not an answer.

**Why:** Enough with an empty answer box has to produce a note from what is already on screen. Treating suggestions as answers would mark a skip as a fact, which the spec forbids.

### 4. The dialog is a fixed tall frame

**Choice:** `GrillModal` uses a paper at least `70vh` tall and `maxWidth="md"`. The iframe fills that content area. The page scrolls the thread (`overflow: auto` on `main`). Drop the 280px iframe height and the resize cap at 900px. Suggestion and question cards keep `--card: #111827` and an accent border.

**Why:** Growing the iframe to the thread's height is what makes a one-question card look short, and it fights a conversation that should scroll inside a stable dialog.

**Alternative:** Let `onResize` keep raising the dialog until 900px. Four turns plus the answer box still overflow a laptop viewport, and the dialog jumps on every turn.

## Risks / Trade-offs

- [More model calls] Four answers plus a draft is five calls, up from two → the cap is four turns, and skip and empty submit do not call the model.
- [Local skip line is plain] A skipped turn's suggestion is a title sentence, not a model line → Enough can still use it, and the next real answer gets a model turn.
- [Suggestions can be thin] A weak model line is replaced by one sentence that names the title → the thread is never only a question.
- [Write grounding gets wider] A suggestion can introduce a detail the operator did not type → the draft may keep it, and invented currency or places that are in none of the sources are still replaced.

## Migration Plan

1. Ship the view and the page together. An old page against a new view would ignore `thread` and look like today, so they go in one change.
2. No database migration. In-flight interviews are in memory and end on restart, as they do now.
3. Rollback is reverting the grill package, `app.html`, and `GrillModal`. Saved notes are untouched.

## Open Questions

None. Turn shape, call timing, and the tall dialog are fixed by the specs.
