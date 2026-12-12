# Tasks

## 1. Assistants screen

- [x] 1.1 Replace the DorphTools label with Assistants in the Dorph AI modal and in English and Chinese strings. Verify `messages.js` and the modal title no longer contain DorphTools, and `locale.test.js` expects Assistants.
- [x] 1.2 Render assistants on the left and RAG collections on the right at `/assistants`. Redirect `/rag`, `/documents`, and `/status` there. Verify a source test reads `App.js` and expects those redirects and one combined screen.
- [x] 1.3 Shrink assistant and RAG cards to a title line and one secondary line, without the large help panel. Verify the card markup no longer includes the old multi-paragraph help text.
- [x] 1.4 Remove `Header` from the Assistants app. Verify `App.js` does not render `Header` and the DORPHTOOLS bar is gone.

## 2. One provider

- [x] 2.1 Delete the System settings UI. On the bk server, resolve the model from the saved Dorph chat-provider row, then `DORPH_AI_*`. Verify a bk test uses a saved provider row instead of `default_llm_provider`, and the Assistants bundle has no provider form.

## 3. Documents in DorphNotes

- [x] 3.1 Move Articles and ScholarForge into DorphNotes at `/dorphdata/documents`, calling the existing bk document APIs. Add the drawer entry. Verify the drawer source contains Documents and the Assistants app does not render `PublishHub`.
- [x] 3.2 Update the DorphNotes nav docs listed in `operator-product-docs` to include Documents and `/dorphdata/documents`. Verify those files name Articles and ScholarForge and the bk document APIs.

## 4. Check

- [x] 4.1 Run `openspec validate assistants-workspace --strict` and the frontend tests touched in tasks 1 and 3. Verify they exit 0.
