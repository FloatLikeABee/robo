# Proposal

## Why

DorphTools is still four products behind one header: Assistants, RAG, Documents, and System. The operator already picks one AI provider in Dorph AI. Documents belong with the other writing modules in DorphNotes. The header only exists to switch those screens.

## What Changes

- **BREAKING:** The user-facing name DorphTools becomes Assistants, in the Dorph AI modal and in English and Chinese. The `bk` process and port stay.
- **BREAKING:** The System screen is gone. There is no `/status` page and no provider, permission, or status form there.
- Assistants and RAG are one screen. Assistants are on the left. RAG collections are on the right. Cards are compact. `/rag` opens that same screen.
- Bk model calls use the Dorph AI chat provider. A saved chat-provider row wins. Otherwise `DORPH_AI_*` is used. Assistants does not grow its own provider form.
- **BREAKING:** Documents (Articles and ScholarForge) leave Assistants. The same screens and the same bk document APIs open from DorphNotes. The Python generators stay in `bk`.
- The DORPHTOOLS header bar is removed. The Dorph AI modal already names the module.

## Capabilities

### New Capabilities

- `assistants-workspace`: One Assistants screen with compact assistant cards on the left and RAG on the right, no System page, no header bar, and the Dorph AI provider.
- `dorphnotes-documents`: DorphNotes hosts Articles and ScholarForge, calling the existing bk document APIs.

### Modified Capabilities

- `operator-product-docs`: The DorphNotes nav sentence includes Documents.

## Impact

- `bk/frontend`: `App.js`, `Header.js`, `AssistantManager.js`, `RAGManager.js`, `SystemStatus.js`, `PublishHub.js`.
- `bk` backend model resolution, so chat and assistants share one provider.
- Dorph AI modal copy in `messages.js` and `AiToolsWorkspaceDrawer.js`.
- DorphNotes drawer and a documents route under `/dorphdata`.
- `README.md` and `docs/agents/03-dorph.md` for the Documents nav line.
- Not in this change: Pewdysseus, Event Logs, Content Maker, or a rewrite of ScholarForge's generation pipeline.
