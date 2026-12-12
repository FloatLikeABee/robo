# Spec Delta

## Purpose

Shows operators what Dorph AI is doing while a reply is in flight, using a compact aurora orb and a live English status instead of a silent spinner.

## ADDED Requirements

### Requirement: In-flight row uses a compact orb
While a Dorph AI reply is in flight and the assistant has no body yet, the transcript SHALL show a compact particle orb in the existing progress row, with mint and ice-blue on charcoal. It SHALL NOT take over the empty chat as a full-screen nebula or hide the composer.

#### Scenario: Waiting for the first tokens
- **WHEN** the operator sends a message and the assistant has not produced content or reasoning yet
- **THEN** the progress row shows a compact animated orb next to a status line
- **AND** the composer stays visible
- **AND** the empty-chat welcome is not replaced by a full-viewport aurora landing

### Requirement: Status names the current phase
The status line SHALL use English copy for the current phase: thinking, searching the Knowledge Library, reading an uploaded file, or calling a workspace tool. Guessed ticker copy MAY appear until the first live status arrives. After a live status event, the line SHALL follow those events until the reply finishes.

#### Scenario: Knowledge search
- **WHEN** the in-flight turn calls the Knowledge Library search
- **THEN** the status names searching knowledge, not a generic Working…
- **AND** the guessed ticker no longer overwrites that line

#### Scenario: Tool call
- **WHEN** the in-flight turn calls a workspace API path
- **THEN** the status names that it is fetching workspace data or running a tool
- **AND** the copy is English

### Requirement: Motion respects reduced motion
When the operator prefers reduced motion, the orb SHALL stay visible without particle animation. The status line SHALL still update.

#### Scenario: Reduced motion
- **WHEN** the browser prefers reduced motion and a reply is in flight
- **THEN** the orb is static
- **AND** the status text still changes with the phase
