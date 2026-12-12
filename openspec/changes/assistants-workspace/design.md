# Design

## Context

See proposal.md. Today `bk/frontend/src/App.js` routes `/assistants`, `/rag`, `/documents` (`PublishHub`: Articles and ScholarForge), and `/status` (`SystemStatus`, including `default_llm_provider`). `Header.js` is the DORPHTOOLS bar in the screenshot. Dorph AI already stores the chat provider in `user_ai_provider` and falls back to `DORPH_AI_*`. DorphNotes navigation lives in `dorph/frontend/src/components/admin/AppDrawer.js`.

## Goals / Non-Goals

**Goals:**

- One Assistants surface, compact, with RAG beside it.
- Documents move as UI, not as a new generator.
- One provider, the Dorph AI one.

**Non-Goals:**

- Renaming the `bk` folder, port 3000, or the API process.
- Porting ScholarForge or Articles from Python into Go.
- Removing the Dorph AI modal chrome.
- Rewriting Pewdysseus.

## Decisions

### 1. Keep the bk process

The modal still iframes bk. Only the visible name and the routes change. `/`, `/rag`, `/documents`, and `/status` redirect to `/assistants`.

Alternative: fold bk into the Dorph Go server. Rejected. The document and RAG APIs already exist there.

### 2. One screen, two columns

`AssistantManager` and the RAG list render in one page. Wide layout is a 50/50 split. Narrow layout stacks assistants above RAG. Cards drop the large help text and use a short title plus one secondary line.

Alternative: keep two routes and only restyle cards. Rejected. The operator asked for one module.

### 3. Provider is resolved on the bk server

When bk needs a model, it reads the latest saved Dorph chat-provider row, then `DORPH_AI_*`. `SystemStatus` and its settings form are deleted. No provider fields are added to Assistants.

Alternative: copy the Dorph provider form into Assistants. Rejected. That is a second source of truth.

### 4. Move the document screens, keep the APIs

Articles and ScholarForge components move into `dorph/frontend` and call the existing bk HTTP API. DorphNotes drawer gains Documents at `/dorphdata/documents`. The Assistants header component is not mounted.

Alternative: iframe PublishHub inside DorphNotes. Rejected. The operator asked for a code move, and the header would still exist to reach it.

## Risks / Trade-offs

- [ScholarForge is a large page] → Move the files and their API client. Do not restyle the pipeline in this change.
- [Bk and Dorph do not share a database connection today] → The provider read uses the Dorph sqlite path the bk process can already see, or the env fallback. Do not add a second settings table.
- [Operator docs still omit Event Logs and Contents & Data] → This change only adds Documents. It does not rewrite the rest of that nav sentence's history.

## Migration Plan

No document data migration. Old `/documents` and `/status` URLs redirect. Rollback is restoring the four routes and the header.

## Open Questions

None.
