# Design

## Context

See proposal.md. Timeline, story (big note), stick-note draft, and generic-data analyze each build one prompt and call `AIService.ChatCompletionLong`. Timelines then cut the source at 48,000 characters and give the call 90 seconds. Research stores 900-character chunks and, per round, puts only the six chunks with the highest lexical overlap into the prompt. The conclusion then puts every round into one prompt. Chat already has a coordinator and `RouteSubAgents`; that path is a different product surface. The ECC skill pack is not installed here (`~/.claude/ecc` is only `state.db`). This design uses the same planning shape as the orchestrator work: explicit phases, one owner for the fan-out, alternatives written down, and one test that fails if the size contract breaks.

## Goals / Non-Goals

**Goals:**

- One condenser owns split, parallel condense, shrink checks, and merge.
- Modules keep their current final prompt and stored document shape. They pass source text through the condenser first.
- Main and part calls share `ChatCompletionLong` on the module provider.
- Specs in `specs/source-map-reduce/spec.md` and the big-note prompt delta are the behavior contract. This document only records how.

**Non-Goals:**

- A second model, a new agent runtime, or routing through the chat coordinator.
- UI copy, new response fields, or rows for intermediate parts.
- Raising the Story Board 2,000-character cap, changing Event Log create, or changing knowledge-library chunk size.
- Raising the timeline URL fetch cap (2 MiB) or the upload byte caps. The new ceiling applies to extracted text.

## Decisions

### 1. One helper, called before the existing prompt

**Choice:** Add `sourceCondenser.Pack(ctx, text, digestInstruction)` in `dorph/handlers`. It returns text that is safe to drop into the existing final prompt. Timeline, big-note, stick-note, generic-data, and research call it. They do not split on their own.

```
source under 12,000 runes → return it
source over 200,000 runes → error "source too large", no model call
otherwise → parts → parallel digests → join in order
            if the join is still over 12,000 runes, Pack the join again
            final module prompt sees only that pack
```

**Why:** The JSON warning is the final call drowning in source. Shrinking first, then reusing today's prompt, fixes every module that stuffs text into one completion without a new document format.

**Alternatives:**

- Retry JSON only, keep the 48,000 cut. Leaves the tail on the floor. The Cambridge-sized URL is the case that fails.
- Fan out on `dorphgraph.ChunkText` (900 runes, 120 overlap). A long PDF becomes dozens of calls, and the merged notes can be as large as the file.
- Chat `RouteSubAgents` or the coordinator provider. Those workers are files, knowledge, notes, and dorphdata. This job is background condensing, and the user asked for the one configured provider.
- A research-style background job and a new status for timelines. The form client already waits 300 seconds. A new job UI is a product change.

### 2. Parts are paragraph windows, at most four in flight

**Choice:** Pack paragraphs (blank-line breaks, otherwise heading lines) into windows of at most 12,000 runes. A single paragraph over the budget splits on sentence boundaries, then on runes. No overlap. A semaphore of 4, results stored by index. Stdlib only (`sync.WaitGroup` and a channel). No `golang.org/x/sync`.

**Why:** Paragraphs keep a dated event intact more often than a fixed rune chop. Four in flight is "several at once" without a burst that trips the one provider. Index order is what makes the last part's event survive.

**Alternative:** Unbounded goroutines per part. Matches "as parallel as possible" and is the first thing that fails under a long PDF.

### 3. Every digest is forced shorter, then the pack recurses

**Choice:** The part prompt asks for plain text, not the module's final JSON, and names a max length of one third of that part (at least 400 runes, and always below the part length). If the reply is empty or not shorter, retry that part once. If it is still not shorter, cut it at a paragraph boundary under that max and continue.

`ponytail:` that cut can drop the tail of one verbose part. Upgrade path is to fail the part instead of cutting, if a module needs a harder fidelity guarantee.

Join in order. If the join is over 12,000 runes, call `Pack` again. Stop after 4 levels. At a one-third shrink, 200,000 runes fits in three levels. A fourth level that is still over budget fails the generate. The error text must not contain "sub-agent" or "split".

**Why:** "Shorter than the input" is only true if we enforce it. Without the cut, a model that echoes the part makes the next level the same size and the recursion does not end. Plain-text digests avoid a second JSON parser on the part path. The final call is the only one that must return the module JSON.

**Alternative:** Fail the whole generate when a digest is merely too long. Stricter, and one chatty reply then burns a long upload the user can already see.

### 4. Same client, one test hook

**Choice:** Part calls and final calls go through one function that invokes `h.aiService.ChatCompletionLong`. It must not call `CoordinatorChatCompletion`. Tests replace that function the way `researchLLMHook` is replaced today. The condenser itself takes the function as an argument so the overlap test does not need a live provider.

**Why:** One function is the place that cannot accidentally pick the coordinator. The hook matches research tests already in the package.

### 5. Where each module calls Pack

**Choice:**

| Module | Source that enters Pack | Digest instruction | Final call |
| --- | --- | --- | --- |
| Timeline | file text + URL text + paste, joined as today | dated or ordered events, one short line each | existing timeline JSON prompt; deadline 4 minutes |
| Story (big note) | the idea, before `bigNoteGeneratePrompt` | facts and beats from the idea, no article | existing prompt, with the pack in place of the idea |
| Stick-note draft | prompt + extracted file text | facts, dates, places, actions | existing draft prompt |
| Generic data | the text that is truncated to 12,000 today | distinct fields and rows, short lines | existing analyze prompt |
| Research job | all extracted upload text, once, before rounds | claims and support, short lines | each round's file block is that pack |
| Research conclusion | joined round notes, only when over 12,000 | short findings, keep uncertainty | existing compose and critic prompts |

Story titles still come from the original idea when the model leaves the title empty. Section backfill (`expandBigNoteFromIdea` and the `##` append) uses the pack, not the raw oversized idea, so a thin reply does not store the whole upload.

Research keeps writing `research_chunk` rows. `retrieveResearchChunks` is removed from the job. Delete it if nothing else calls it. The digest is a local variable for that job, not a new column.

Timeline paste over 100,000 characters and story ideas over 8,000 characters are no longer rejected when they are within 200,000. Over 200,000 is HTTP 400, body error containing `source too large`. The old timeline JSON failure stays HTTP 500 with `AI did not return JSON for the timeline`.

### 6. One repair retry on the final JSON call

**Choice:** For timeline, stick-note draft, and generic-data analyze, a final reply that `parseModelJSON` cannot read is sent back once as "reply with only the JSON object", without attaching the previous reply. Stories keep their current single retry and plain-markdown fallback. Do not add a third story attempt.

**Why:** A short source can still come back as prose. Splitting does not fix that. One retry is the repair big notes already use. Omitting the bad reply keeps the second call small.

### 7. Phases

1. Condenser and its tests, no module changes.
2. Timeline, including the 4-minute deadline and the JSON retry. This is the warning in the screenshot.
3. Stories, stick-note drafts, generic data.
4. Research upload digest and conclusion pack.

Each phase is callable on its own. Later phases only add call sites.

## Risks / Trade-offs

- [One slow provider] Four parallel long calls plus a merge can approach the 4-minute timeline budget → the form client allows 300 seconds; if the deadline hits, the existing retryable failure stands. Do not add a job UI in this change.
- [Lossy digests] A part summary can drop a minor fact → order is preserved and the tail is included, but this is not a verbatim reader. The final prompt still says not to invent.
- [Verbose model] The paragraph cut throws away the end of one digest → named in the ponytail comment; the alternative is failing the generate.
- [Research cost] One condense of the upload, reused for every round, instead of five condenses → rounds share the same file context. That is acceptable because the rounds already differ by search query.
- [Huge PDF] Extracted text over 200,000 runes now errors instead of silently using the first 48,000 → the user sees `source too large` rather than a timeline of the first pages only.
- [Tests racing on the hook] Package-level hook, same as `researchLLMHook` → tests set it with `t.Cleanup` and do not call `t.Parallel`.

## Migration Plan

1. Ship the helper and timeline first. No schema change. Restart Dorph.
2. Wire the other modules in the same release. Old rows are untouched.
3. Rollback is reverting the handlers. Stored documents stay as they were written. In-flight research jobs started on the old binary keep the old path until restart.

## Open Questions

None. Bounds, provider, and which modules participate are fixed by the specs.
