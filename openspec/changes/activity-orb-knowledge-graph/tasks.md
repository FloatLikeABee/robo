# Tasks

## 1. Live status

- [x] 1.1 Emit SSE `status` from the management tool loop (Thinking… at round start; Searching Knowledge Library… / Reading knowledge files… / Fetching workspace data… / Running Dorph tools… from the path). Wire `postChatStream` `onStatus` so the guessed ticker stops after the first live line. Verify a handler test maps `/api/graph/search` to knowledge copy and the stream client parses `event: status`.

## 2. Activity orb

- [x] 2.1 Replace `.ai-progress-dot` with a compact mint/ice particle orb in the existing progress row (static under `prefers-reduced-motion`). Do not add a full-screen aurora empty state. Verify the in-flight row still shows English status beside the orb, the composer stays visible, and a small canvas/unit check covers reduced-motion.

## 3. Graph explore

- [x] 3.1 Add `GET /api/graph/explore` on the existing graph auth path. Return capped `{ nodes, edges, available }` from `pkg/dorphgraph` (Entity, Chunk via DESCRIBES, existing rels). Verify empty/`available: false` when Neo4j is off, a node cap, and no invented edges from the MySQL file list.

## 4. Knowledge Library graph view

- [x] 4.1 Add List | Graph on Knowledge Library in Context & Knowledge. Graph is a 2D canvas (force layout, pan/zoom, click detail strip) using twilight tokens. Keep the file list. Verify both views exist, there is no Files tab, click shows title/type, and Neo4j-off shows English unavailable copy.

## Workflow follow-up

- Archive the change after review with `/opsx:archive`.
