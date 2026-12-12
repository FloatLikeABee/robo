# Spec Delta

## Purpose

Serves the last open-source Notable notebook in Graphite Aurora, stores notes as files, and leaves Dorph notes alone.

## ADDED Requirements

### Requirement: Pinned open release
The running notebook MUST be upstream Notable tag v1.5.1. It MUST NOT be the closed-source current app, and it MUST NOT follow the master branch that has no application source.

#### Scenario: Version pin
- **WHEN** an operator inspects the Notable tree
- **THEN** it is pinned to tag v1.5.1 and includes the AGPL-3.0 license text

### Requirement: Graphite Aurora
The notebook UI MUST be dark. Its page background MUST be charcoal `#11151B`, its accent MUST be teal `#65D6C4`, and its highlight MUST be ice-blue `#83B9FF`. The title MUST say Notable.

#### Scenario: Opened notebook
- **WHEN** the operator opens a loaded Notable notebook
- **THEN** the surface uses those three colors and the title says Notable

### Requirement: File notes
A note the operator writes MUST be stored as a file under `./data/notable` and MUST still be there after the notebook UI is reloaded. The notebook MUST NOT create a Dorph note row for that write.

#### Scenario: Reload keeps the note
- **WHEN** the operator writes a note and reloads the notebook UI
- **THEN** the same note text is still available from `./data/notable`

#### Scenario: Dorph notes stay separate
- **WHEN** the operator writes a Notable note
- **THEN** the Dorph agent-notes list does not gain that note

### Requirement: License boundary
The Notable tree MUST keep its AGPL-3.0 license. The Dorph Go server MUST NOT compile that tree into its binary.

#### Scenario: Server build
- **WHEN** the Dorph server is built
- **THEN** the build does not embed the Notable tree

### Requirement: Existing notes stay
Opening Notable MUST NOT remove or replace DorphNotes, the agent-notes modal, or the note pool.

#### Scenario: Other notes still open
- **WHEN** Notable is available from the header
- **THEN** DorphNotes and agent notes still open as they did before
