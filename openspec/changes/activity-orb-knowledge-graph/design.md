# Design

## Context

See proposal.md for motivation. In-flight chat already has `loadingStatus` plus `runAiProgress` (guessed ticker) and `.ai-progress-dot`. The SSE client only handles `reasoning`, `content`, `error`, and `done`. The management tool loop silences orchestrator tokens until a round finishes, so the ticker is the only signal during tools. Knowledge Library is a file list in `HybridContextDrawer`. Neo4j already has `Entity`, `Chunk`, `DESCRIBES`, and `UpsertRel`; `POST /api/graph/search` returns hits, not a drawable graph. GraphRAG is optional. Product UI stays English and dark. No Files workspace.

## Goals / Non-Goals

**Goals:**

- Live English status during a turn, with a compact mint/ice particle orb in the existing progress row.
- A List | Graph toggle on Knowledge Library that draws the Neo4j neighborhood on a 2D canvas.

**Non-Goals:**

- Full-screen aurora empty state, model picker chrome from the sample, or Three.js.
- Neo4j Bloom clone (entity tree, type filters, third inspector column).
- New graph npm packages, vis-network, cytoscape, sigma, 3d-force-graph.
- Restoring a Files tab. Changing compact HTML skill or grill write.

## Decisions

### Compact orb in the progress row, not a landing
The second sample is an idle nebula. Operators still need the composer and welcome. Replace `.ai-progress-dot` with a ~56px canvas orb (sparse particles, mint `#65D6C4` / ice `#83B9FF` on charcoal). Keep the status text beside it. `prefers-reduced-motion: reduce` draws a static orb.

**Alternative considered:** Full-viewport aurora while idle. Rejected — hides the composer and is a second product.

### SSE `status` beats the ticker
Add `event: status` with a single English line. `chatWithManagementTools` emits at round start (`Thinking…`) and before each tool (`Searching Knowledge Library…` for `/api/graph/search`, `Reading knowledge files…` for `/api/knowledge/`, `Fetching workspace data…` for `/api/tran/`, else `Running Dorph tools…`). `postChatStream` gets `onStatus`. The guessed ticker stops after the first live event. File-upload (non-SSE) keeps the ticker.

**Alternative considered:** Parse reasoning text for verbs. Unreliable. **Alternative:** Stream tool JSON to the bubble. Too noisy; status line is enough.

### Graph explore API, not search hits as fake nodes
`GET /api/graph/explore` (same auth prefix as `/api/graph/search`) returns `{ nodes: [{ id, title, type, summary }], edges: [{ from, to, type }] }`. `pkg/dorphgraph` adds a capped neighborhood read (`Entity` plus optional `Chunk` via `DESCRIBES`, plus existing rels, hard cap ~80 nodes). Empty or Neo4j-off → 200 with empty arrays plus `available: false`; the UI shows English unavailable copy. Do not invent a graph from the MySQL file list.

**Alternative considered:** Client-side edges from search hits. Hits are chunks, not a topology.

### Canvas 2D in the Knowledge Library pane
One helper: force layout (repel + springs + center), pan, wheel zoom, click → detail strip under the canvas. Colors from twilight tokens. No third column.

**Alternative considered:** cytoscape. New dependency and a heavier UI than the pane.

### ECC
The ECC skill pack is not installed on this machine (`~/.claude/ecc` is only `state.db`). Design uses the existing GraphRAG store and canvas instead of a new visualization stack.

## Risks / Trade-offs

- [Dense graphs freeze the pane] → Cap nodes server-side; pause rAF when the tab is hidden.
- [Neo4j down looks like a blank canvas] → `available: false` empty state; List still works.
- [Status events leak paths] → Map to English phrases; do not show raw URLs in the transcript.
- [Orb distracts] → Compact, one row; reduced-motion static.

## Migration Plan

Ship with Dorph AI. No schema migration; Neo4j constraints already exist. Rollback is revert; search and file list stay.

## Open Questions

None that change specs or tasks. Neighborhood Cypher can add more rel types later without a new capability.
