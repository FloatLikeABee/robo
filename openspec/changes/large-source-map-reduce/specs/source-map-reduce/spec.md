# Spec Delta

## Purpose

Condenses oversized file, URL, and paste sources in the background so timeline, story, research, stick-note, and generic-data generation return a normal document instead of a JSON warning.

## ADDED Requirements

### Requirement: Small sources stay one call
When combined source text is at most 12,000 characters, Dorph MUST send that text in one generation call on the configured AI provider and MUST NOT split it.

#### Scenario: Short timeline paste
- **WHEN** a timeline is generated from 2,000 characters of pasted text
- **THEN** the model is called once for that generate
- **AND** the call's source text is the paste

### Requirement: Oversized sources are split and merged
When combined source text is over 12,000 characters and at most 200,000 characters, Dorph MUST split it on paragraph or heading boundaries, condense every part, and build the final document from those digests. Each digest MUST be shorter than its part. The source text given to the final call MUST be at most 12,000 characters and MUST NOT be the raw source.

#### Scenario: Long timeline URL
- **WHEN** a timeline is generated from 40,000 characters of URL text
- **THEN** more than one condense call runs before the final call
- **AND** each condense result is shorter than its part
- **AND** the final call's source text is at most 12,000 characters
- **AND** the final call's source text is not the raw URL text

### Requirement: Split calls share the module provider
Condense calls and the final call MUST use the same AI provider the module already uses. A separately configured coordinator provider MUST NOT receive these calls.

#### Scenario: Coordinator is configured
- **WHEN** a coordinator provider is configured and a timeline source needs condensing
- **THEN** the condense calls and the final call use the module provider
- **AND** they do not use the coordinator provider

### Requirement: Parts run together with a cap
When a source splits into two or more parts, Dorph MUST run more than one part call at the same time and MUST NOT run more than four part calls at the same time. The final call MUST wait until every part has a digest.

#### Scenario: Four parts overlap
- **WHEN** a source splits into four parts
- **THEN** more than one part call is in flight together
- **AND** no more than four part calls are in flight together
- **AND** the final call starts only after all four digests exist

### Requirement: Source order survives the merge
Digests MUST be merged in source order. Text that appears only in the last part MUST remain available to the final call.

#### Scenario: Tail fact is kept
- **WHEN** the only mention of a dated event is in the last part of a timeline source
- **THEN** the source text given to the final call contains that event's digest

### Requirement: A failed part fails the generate
If a part does not return a usable shorter digest after one retry, Dorph MUST fail the generate and MUST NOT store a document that omits that part. The error text MUST NOT contain "sub-agent" or "split".

#### Scenario: One part returns nothing
- **WHEN** one part of a timeline source returns an empty digest twice
- **THEN** no timeline row is created
- **AND** the error text does not contain "sub-agent" or "split"

### Requirement: Above the ceiling is an error
When combined source text is over 200,000 characters, Dorph MUST reject it with an error that includes "source too large" and MUST NOT call the model.

#### Scenario: Huge paste
- **WHEN** a timeline paste is 200,001 characters
- **THEN** the response is an error containing "source too large"
- **AND** the model is not called

### Requirement: In-range long text is not chopped or refused
Timeline paste and story ideas at most 200,000 characters MUST be accepted and generated. Dorph MUST NOT silently keep only the first 48,000 characters of a timeline source. A story idea of 8,001 characters MUST NOT be rejected as too long.

#### Scenario: Timeline no longer drops the tail
- **WHEN** a timeline source is 60,000 characters
- **THEN** generation runs
- **AND** the text after character 48,000 is included in some part

#### Scenario: Story idea over 8,000 is accepted
- **WHEN** a story idea is 9,000 characters
- **THEN** the request is not rejected for length
- **AND** generation runs

### Requirement: Final JSON gets one repair retry
When the final timeline, stick-note, or generic-data call returns no JSON object, Dorph MUST call the model once more for that final step. If the retry also returns no JSON object, Dorph MUST return that module's existing JSON error. A success response MUST NOT add fields that describe condensing.

#### Scenario: Timeline prose then JSON
- **WHEN** the final timeline call returns prose and the retry returns a JSON object with markdown
- **THEN** the timeline is stored from that JSON
- **AND** the response has no field naming splits or agents

#### Scenario: Timeline still not JSON
- **WHEN** the final timeline call and its retry both return prose
- **THEN** the error is "AI did not return JSON for the timeline"

### Requirement: Research uses the whole upload
Each research round MUST receive either the full extracted upload text, when that text is at most 12,000 characters, or one shorter digest of all of it. The round MUST NOT omit upload text only because a lexical score ranked it outside the top six chunks.

#### Scenario: Eight short chunks are not trimmed to six
- **WHEN** uploaded research text is at most 12,000 characters and would previously have been eight search chunks
- **THEN** the round prompt includes that full upload text
- **AND** it does not include only six of the chunks

#### Scenario: Long upload is condensed before the round
- **WHEN** uploaded research text is 40,000 characters with a unique marker in the first part and a unique marker in the last part
- **THEN** each marker is sent to a condense call
- **AND** the round prompt's file context is shorter than the upload
- **AND** the round prompt's file context is not six raw chunks

### Requirement: Long research notes are condensed before the conclusion
When joined research round notes exceed 12,000 characters, the conclusion prompt MUST use a shorter digest of those notes instead of the raw pack.

#### Scenario: Long round pack is condensed
- **WHEN** joined research round notes exceed 12,000 characters
- **THEN** the conclusion prompt's source pack is shorter than those notes
- **AND** the conclusion prompt does not contain the raw pack

### Requirement: Stick notes and generic data use the same size rule
Stick-note AI drafts and generic-data analyze MUST condense a source over 12,000 characters before the final call, and MUST reject a source over 200,000 characters with "source too large" without calling the model.

#### Scenario: Stick-note file over one call
- **WHEN** a stick-note draft is generated from 30,000 characters of file text
- **THEN** the final draft call's source text is at most 12,000 characters
- **AND** that source text is shorter than the file text

#### Scenario: Generic data over the ceiling
- **WHEN** generic-data analyze is given 200,001 characters of source text
- **THEN** the response is an error containing "source too large"
- **AND** the model is not called

### Requirement: Condensing stays off unrelated flows
This condenser MUST NOT run for Story Board generation, Event Log create, or Dorph AI chat routing.

#### Scenario: Story Board cap unchanged
- **WHEN** a Story Board prompt is longer than 2,000 characters
- **THEN** the request is rejected for length
- **AND** the condenser does not run

#### Scenario: Event log create does not condense
- **WHEN** a client creates an event log with a title and a time
- **THEN** the create does not call the condenser

#### Scenario: Chat does not condense
- **WHEN** a Dorph AI chat turn routes workers such as files, knowledge, notes, or dorphdata
- **THEN** that routing does not call the condenser

### Requirement: Timeline generate can outlast one call
Timeline generate MUST allow at least four minutes for the whole request. It MUST NOT fail the request at 90 seconds while condensing is still running.

#### Scenario: Condensing past 90 seconds
- **WHEN** timeline condensing is still running at 90 seconds and finishes with a valid document before four minutes
- **THEN** the timeline is stored
- **AND** the client does not receive a deadline error
