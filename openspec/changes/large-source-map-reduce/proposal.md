# Proposal

## Why

Timeline generate shows "AI did not return JSON for the timeline" when a file, URL, or paste is large. The handler silently cuts the source at 48,000 characters and asks for one JSON document in a single 90-second call. The same stuffing pattern is in stories (big notes), research, stick-note drafts, and generic data. A long source either overflows the reply or drops the tail, so the model returns prose or a cut-off object and the module surfaces a JSON warning.

## What Changes

- When combined source text fits one call, generation stays one call on the configured AI provider.
- When it does not fit, Dorph splits it on paragraph and heading boundaries, condenses the parts in parallel, and merges those shorter digests before the existing generator runs. The user still sees the current Generate action. No sub-agent UI, progress copy, or stored split rows.
- Main and split calls use the same AI client. A coordinator provider, when configured, is not used for this work.
- Each split result must be shorter than its input. The merged pack must fit one final call. The published timeline, story, research conclusion, stick note, or generic-data result keeps today's shape and length target.
- If the final structured reply is not JSON, Dorph retries that final call once, then returns the existing module error. Stories still fall back to plain markdown after that retry, as they do now.
- Replace silent truncation. Timeline paste and story ideas that are long but under a hard ceiling are condensed instead of rejected or chopped. Text above the ceiling returns a clear "source too large" error.
- Research file context for a job becomes one condensed digest of the uploaded text, not the six highest lexical chunks. The conclusion condenses the round pack the same way when that pack is oversized.
- Final document prompts still include the html-anything skill. Split prompts only extract a short digest.

## Capabilities

### New Capabilities

- `source-map-reduce`: Split oversized module source text, condense the parts in parallel on the current AI provider, and merge the shorter results before timeline, story, research, stick-note, and generic-data generation.

### Modified Capabilities

- `dorph-generated-document-theme`: An oversized story idea may reach the final generate prompt as a shorter digest of that idea. The prompt still forbids facts the idea does not support, still asks for at least three `##` sections, and still includes the html-anything skill. An idea that fits one call is still passed through in full.

## Impact

- Dorph handlers for timelines, big notes, research jobs, stick-note AI drafts, and generic-data analyze.
- Timeline generate deadline moves from 90 seconds toward the client timeout already used by these forms (up to five minutes) so several split calls can finish. No new API fields and no frontend controls.
- No new model provider, no chat-coordinator routing, and no database table for intermediate splits.
- Story Board stays a short creative prompt with its current length cap. Event Logs stay title-and-time creates. Chat sub-agents (`files`, `knowledge`, `notes`, `dorphdata`) are unchanged.
