# Spec Delta

## Purpose

Moves Articles and ScholarForge into DorphNotes while the document APIs stay on the bk server.

## ADDED Requirements

### Requirement: Documents opens in DorphNotes
DorphNotes MUST offer a Documents entry. It MUST show Articles and ScholarForge with the same actions they have in bk today: chapter generation, thesis and article compose, review, revise, and PDF export. Those screens MUST call the existing bk document APIs. The Assistants app MUST NOT show a Documents page.

#### Scenario: Open Documents from DorphNotes
- **WHEN** the operator opens Documents in DorphNotes
- **THEN** Articles and ScholarForge are available
- **AND** a generate or export action is sent to the bk document API

#### Scenario: Documents left Assistants
- **WHEN** the operator opens `/documents` in the Assistants app
- **THEN** they land on the Assistants screen
- **AND** Articles and ScholarForge are not rendered there

### Requirement: The Assistants header bar is gone
The Assistants app MUST NOT render the DORPHTOOLS header bar or its nav icons. The Dorph AI modal title remains the module name.

#### Scenario: Embedded Assistants
- **WHEN** the Assistants screen is shown inside the Dorph AI modal
- **THEN** there is no DORPHTOOLS bar
- **AND** there is no icon row for Assistants, RAG, Documents, or System
