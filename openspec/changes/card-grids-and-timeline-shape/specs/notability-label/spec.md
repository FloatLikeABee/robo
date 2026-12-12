# Spec Delta

## Purpose

Renames the header notebook the operator sees from Notable to Notability without moving its files.

## ADDED Requirements

### Requirement: The visible name is Notability
The header control, the modal title, and the close control MUST say Notability. They MUST NOT say Notable.

#### Scenario: Open the notebook
- **WHEN** a signed-in operator opens the header notebook
- **THEN** the control they used says Notability
- **AND** the modal title says Notability

### Requirement: Storage and the notebook layout stay
The rename MUST NOT move `./data/notable`, change port 7021, or replace the notebook layout inside the modal.

#### Scenario: Existing notes
- **WHEN** the operator opens Notability after the rename
- **THEN** the notes that were in the notebook are still listed
- **AND** the three-pane layout is still the layout inside the modal
