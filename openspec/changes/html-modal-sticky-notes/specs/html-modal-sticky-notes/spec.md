# Spec Delta

## Purpose

Gives operators a full-screen HTML reading workspace with free-position transparent sticky notes on DorphNotes HTML tabs and Study Notes, without altering stored or published HTML.

## ADDED Requirements

### Requirement: HTML tab opens workspace modal

On DorphNotes Stories, Timelines, Research, and case-task HTML tabs, the system SHALL provide a control that opens a modal HTML workspace for the current record’s rendered HTML.

#### Scenario: Stories HTML tab

- **WHEN** the operator is on the Stories record HTML tab and taps **Open workspace**
- **THEN** a modal opens showing the rendered story HTML for that record

#### Scenario: Timelines and Research

- **WHEN** the operator is on the HTML tab of a timeline or research record and taps **Open workspace**
- **THEN** the same modal opens for that record’s HTML content

### Requirement: Workspace toolbar adds sticky notes

The HTML workspace modal SHALL include a toolbar with an **Add sticky note** action and a way to dismiss the modal.

#### Scenario: Add note

- **WHEN** the operator taps **Add sticky note**
- **THEN** a new 200×200 px sticky note appears on the document canvas with a draggable header and editable body

### Requirement: Sticky note shape and drag behavior

Each sticky note MUST be a square box 200 px wide and 200 px tall, use a translucent panel treatment, and expose a header strip used as the sole drag handle so the note can be placed anywhere over the scrolling HTML.

#### Scenario: Reposition

- **WHEN** the operator drags the sticky note header and releases
- **THEN** the note remains at the new position relative to the document scroll content

### Requirement: Private persistence

Sticky note text, color, and position MUST be stored per signed-in operator and record using the existing private annotation APIs. Stored HTML and published pages MUST NOT include sticky markup.

#### Scenario: Reload

- **WHEN** the operator reopens the workspace for the same record
- **THEN** previously saved sticky notes appear at their saved positions with the same text

### Requirement: Study Notes use the same workspace

Study Notes SHALL use this workspace for HTML review instead of line-number gutters or line-anchored comment placement in the editor.

#### Scenario: Open from study note

- **WHEN** the operator opens HTML workspace from an Event Logs study note
- **THEN** the modal shows the note body HTML and supports the same sticky note toolbar and drag behavior

#### Scenario: No line gutter

- **WHEN** the operator views the study note editor
- **THEN** the line-number gutter and line-based comment chips are not shown

### Requirement: Sticky notes do not alter source HTML

Saving sticky notes MUST NOT change the underlying `html_content`, story HTML, timeline HTML, research HTML, case-task HTML, or study note body fields.

#### Scenario: Publish after stickies

- **WHEN** the operator publishes a DorphNotes record that has sticky notes in the workspace
- **THEN** the published HTML contains no sticky note elements or text from those notes