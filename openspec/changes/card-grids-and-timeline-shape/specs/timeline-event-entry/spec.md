# Spec Delta

## Purpose

Makes a new timeline a sequence of times and details, whether the operator types it, pastes it, or asks AI to write it.

## ADDED Requirements

### Requirement: Manual create edits events
New timeline MUST offer a title, a description, and an ordered list of events. Each event MUST have a time and a detail. The operator MUST be able to add, remove, and reorder events before saving. Saving MUST store that order.

#### Scenario: Three events
- **WHEN** the operator enters a title, a description, and three events and saves
- **THEN** the timeline shows those three events in the entered order
- **AND** each event shows its time and its detail

### Requirement: A matching paste fills the same fields
Pasting `{title; description; time range - [1. time - detail; 2. time - detail]}` MUST fill the title, the description, and the numbered events. The operator MUST be able to edit those fields before saving.

#### Scenario: Two-event paste
- **WHEN** the operator pastes a block with a title, a description, and two numbered time-detail pairs
- **THEN** the form shows that title, that description, and those two events
- **AND** nothing is saved until the operator saves

### Requirement: AI create returns events
When the operator creates a timeline with AI, the result MUST be a title, a description, and an ordered list of events with a time and a detail. The saved timeline MUST NOT be only a prose essay.

#### Scenario: AI timeline
- **WHEN** AI create finishes for a new timeline
- **THEN** the timeline shows an ordered event list
- **AND** each event has a time and a detail

### Requirement: Unstructured source keeps the detail and placeholders the time
When uploaded or pasted text does not match the event format, each block MUST become an event detail as a paragraph. The time MUST be the placeholder `—`. The product MUST NOT invent a clock time for that event.

#### Scenario: Plain paragraphs
- **WHEN** the operator pastes two paragraphs that contain no time-detail pairs
- **THEN** the form shows two events
- **AND** each time is `—`
- **AND** each detail is that paragraph

### Requirement: Existing timelines stay until edited
A timeline saved before this shape MUST keep its current content until the operator edits and saves it.

#### Scenario: Old timeline
- **WHEN** the operator opens a timeline that was saved as markdown before this change and does not save
- **THEN** the stored content is unchanged
