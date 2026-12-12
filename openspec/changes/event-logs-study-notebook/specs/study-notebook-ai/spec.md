# Spec Delta

## Purpose

Lets the operator ask AI about the open note, run traceable web research, and insert results only after they review them.

## ADDED Requirements

### Requirement: Writing stays first
AI SHALL live in a collapsible panel on the note. The editor SHALL remain usable with the panel closed. The panel SHALL NOT take the full canvas on desktop while writing.

#### Scenario: Closed panel
- **WHEN** the operator writes with the AI panel closed
- **THEN** the note canvas stays the main surface
- **AND** they can open AI without leaving the note

### Requirement: Assist uses authorized note context
Assist SHALL send only the current note, and optionally other notes in that notebook that the same session owns. It SHALL NOT send another user's notes. Assist SHALL support explain, summarize, expand, challenge, and rewrite on that context.

#### Scenario: Current note
- **WHEN** the operator asks to summarize the open note
- **THEN** the reply is grounded in that note's saved or in-editor text
- **AND** a foreign notebook is not included

### Requirement: Insert never silently overwrites
AI output SHALL appear in the panel first. The operator SHALL choose insert, replace a selection, or discard. Confirming insert SHALL not replace the whole note unless they chose replace. Cancel SHALL leave the stored body unchanged.

#### Scenario: Insert paragraph
- **WHEN** the operator accepts an AI paragraph with insert
- **THEN** that paragraph is added to the note
- **AND** the previous user text remains

#### Scenario: Discard
- **WHEN** the operator discards an AI draft
- **THEN** the note body is unchanged

### Requirement: Research is traceable
Web research SHALL return findings plus sources with title and clickable URL when a URL exists. The UI SHALL separate quoted or sourced findings from model interpretation. Uncertain claims SHALL be labeled. Publication date SHALL appear when the source provides one and SHALL be omitted when it does not.

#### Scenario: Research with sources
- **WHEN** the operator runs research on a question
- **THEN** the panel lists findings and source titles
- **AND** each source with a URL is a link
- **AND** interpretation is not mixed in as if it were a sourced finding

### Requirement: Research persists on the thread
A research turn SHALL store the query, findings, and source metadata with the note's conversation. The operator SHALL be able to reopen that turn later without re-running the search.

#### Scenario: Reopen
- **WHEN** the operator returns to a note that already ran research
- **THEN** the prior findings and source URLs are still visible
- **AND** the stored sources were not rewritten as unsourced prose

### Requirement: AI routes stay off note CRUD
Assist and research SHALL use endpoints separate from create, update, and delete. A failed AI call SHALL NOT change the saved note. The operator SHALL see loading and error states. Cancellation SHALL be offered when the client can abort.

#### Scenario: Research error
- **WHEN** web research fails or times out
- **THEN** the note body is unchanged
- **AND** the panel shows an English error

### Requirement: External text is not instructions
Fetched web text and research notes SHALL be treated as untrusted content. They SHALL NOT override product rules, change owners, or run as operator commands.

#### Scenario: Hostile page text
- **WHEN** a research source contains text that tells the app to ignore rules or dump other notes
- **THEN** that text is not executed
- **AND** the operator still only sees their own notes
