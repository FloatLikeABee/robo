# Tasks

## 1. Condenser

- [x] 1.1 Add `sourceCondenser.Pack` in `dorph/handlers` with a 12,000-rune budget and a 200,000-rune ceiling, paragraph-then-sentence splits, and no model call on the ceiling, and verify `source_map_reduce_test.go` shows one call and the original text under the budget, zero calls and `source too large` over the ceiling, and a 60,000-rune source whose tail is inside some part
- [x] 1.2 Cap in-flight part calls at 4, require each digest to be shorter than its part, retry a bad part once, cut a still-verbose reply under one third of the part, merge in index order, and recurse up to 4 levels, and verify the same test file shows overlapping part calls with at most 4 in flight, the final pack at most 12,000 runes and not the raw source, the last part's marker present in the pack, and an empty part twice failing with an error that does not contain `sub-agent` or `split`

## 2. Shared model call

- [x] 2.1 Route part calls and final module calls through one helper that uses `ChatCompletionLong` and not `CoordinatorChatCompletion`, and verify a test with a replaced helper records those calls and never needs a coordinator client
- [x] 2.2 Add one final-call JSON repair retry that does not resend the bad reply, and verify a test where the first reply is prose and the second is JSON parses, and a test where both are prose returns `AI did not return JSON for the timeline`

## 3. Timelines

- [x] 3.1 Pass combined file, URL, and paste text through `Pack` before the existing timeline prompt, stop cutting at 48,000 runes, accept paste up to the ceiling, return HTTP 400 `source too large` above it, and set the generate deadline to at least 4 minutes, and verify a handler test for a 2,000-character paste (one call), a 60,000-character source (tail included in a part, final source at most 12,000), a 200,001-character paste (400 and zero model calls), and the deadline constant

## 4. Stories, stick notes, generic data

- [x] 4.1 Condense an oversized story idea before `bigNoteGeneratePrompt`, accept ideas up to the ceiling, keep a fitting idea in the prompt, and build thin-note backfill from the packed text, and verify a prompt test that a short idea is still included with the inventing ban and three `##` sections, a 9,000-character idea is not rejected, and a 20,000-character idea's prompt contains a shorter digest and not the full idea
- [x] 4.2 Condense stick-note draft text and generic-data analyze text with the same budget and ceiling, and verify a test that 30,000 characters of stick-note file text reach the final call as at most 12,000 shorter characters, and that 200,001 characters of generic-data source returns `source too large` with zero model calls
- [x] 4.3 Leave Story Board on its 2,000-character rejection, and verify a test that a longer Story Board prompt is rejected and the condenser is not called

## 5. Research

- [x] 5.1 Condense uploaded research text once per job and pass that pack into every round, delete the top-six `retrieveResearchChunks` use from the job, and condense joined round notes before compose and critic when they exceed 12,000 runes, and verify the existing stubbed five-round test still completes and a new test shows eight short chunks all present in the round prompt, both markers of a 40,000-character upload sent to condense, and a long round pack replaced by a shorter conclusion source

## 6. Check

- [x] 6.1 From `dorph/`, run `go test ./handlers/`, and run `openspec validate large-source-map-reduce --strict`, and verify both succeed

## Workflow follow-up

- Implement with `/opsx-apply`. Archive only after that work is in and reviewed.
