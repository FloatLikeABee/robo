# Proposal

## Why

While Dorph AI is working, the transcript only shows a guessed ticker and an 8px pulse. Operators cannot tell thinking from a tool call or a Knowledge Library search. The Knowledge Library is a file list even though Neo4j GraphRAG already stores Entity/Chunk nodes — there is no way to see how those documents connect.

## What Changes

- Replace the in-flight 8px pulse with a compact particle orb (sample aurora language, mint/ice on charcoal) plus a live status line. Keep it in the existing assistant progress row. Do not replace the empty chat with a full-screen nebula landing.
- Stream real `status` SSE events from the management tool loop (thinking, tool path, knowledge search, file parse). Keep the guessed ticker only until the first live event.
- Add a Graph view inside Context & Knowledge → Knowledge Library: canvas force graph of Neo4j Entity/Chunk nodes, click for a detail strip. Keep the file list. No Files workspace, no Bloom clone, no new graph npm package.
- Public Event Logs forms, pixel-art fixtures, grill write, and compact HTML skill stay as they are.

## Capabilities

### New Capabilities

- `dorph-agent-activity-indicator`: While a Dorph AI reply is in flight, the transcript shows a compact animated orb and a meaningful status for thinking, tools, knowledge search, and file reads.
- `dorph-knowledge-graph-explorer`: The Knowledge Library can show an interactive graph of GraphRAG entities and chunks, using the existing Neo4j store, without leaving Context & Knowledge.

### Modified Capabilities

- (none)

## Impact

- Dorph AI: `SkoolAiChat.js` progress row, `chatStreamClient.js`, `aiProgress.js`, Knowledge Library in `HybridContextDrawer.js`, new canvas helper.
- Dorph API: `chat_stream.go` / management tool loop status events; new `/api/graph/explore` on the existing graph auth path; `pkg/dorphgraph` neighborhood read.
- Tests for status copy, SSE `status` events, explore payload shape, and canvas unit checks.
- No new npm graph/3D libraries. GraphRAG/Neo4j stays optional (`/api/graph/health`).
