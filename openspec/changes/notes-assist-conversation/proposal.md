# Proposal

## Why

Notes & TODOs AI assist is a short quiz. Each turn replaces the last one, so the operator only sees "Question 1 of 1" and an empty answer box. Enough is already on the page, but a draft still depends on answers, and the assistant never offers a usable take of its own.

## What Changes

- Each assistant turn leads with a short suggestion the note could use, then one question about the title or the answer just given. It does not open with a greeting or a bare question.
- The page keeps the whole thread. Later questions do not erase earlier suggestions, questions, or answers.
- Enough, on any turn and even with no answers, writes a draft from the title, the existing body context, the suggestions already on screen, and whatever answers exist. Use this still applies that draft. Cancel still leaves the editor unchanged.
- The Notes & TODOs dialog is tall enough to show several turns, and the thread scrolls inside it.
- The interview still stops at four turns. Skip still does not count as an answer and does not call the model. A stop phrase such as "enough" still finishes instead of being stored as an answer.
- The model may be called once per assistant turn and once to write the draft. The old ceiling of two calls for the whole interview is removed.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `note-ai-grill`: The assist thread suggests and stays visible, Enough drafts from that thread, and the modal is tall. Session rules, kinds, the confirm step, and colour-free draft text stay as they are.

## Impact

- Grill page in `dorph/grill/app.html`, interview state in `dorph/grill`, and the Notes & TODOs dialog in `dorph/frontend/src/components/notesTodos/GrillModal.jsx`.
- The same page is the MCP grill app, so the thread layout applies there too.
- No new API fields are required beyond a suggestion string on each turn. No schema change. Drafts stay body text, not HTML.
