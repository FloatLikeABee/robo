# Spec Delta

## Purpose

Opens the Pewdysseus workspace from Dorph AI in a large modal, the same shell pattern as DorphNotes and DorphTools, without taking over the chat underneath.

## ADDED Requirements

### Requirement: Pewdysseus opens from the Dorph AI header
The Dorph AI header MUST offer a Pewdysseus control in English and Chinese. Activating it MUST open Pewdysseus in a modal over the chat. The modal MUST stay inside Dorph AI.

#### Scenario: Open Pewdysseus
- **WHEN** the operator activates Pewdysseus in the Dorph AI header
- **THEN** a modal shows the Pewdysseus workspace over the chat
- **AND** the chat route underneath is not replaced

### Requirement: The modal matches the large shell size
The Pewdysseus modal MUST use the same large shell size as DorphNotes and DorphTools: about 96 percent of the viewport width and about 96 percent of the viewport height. It MUST NOT be capped near 1200 pixels wide.

#### Scenario: Width matches the other shell modals
- **WHEN** the operator opens Pewdysseus on the same window as DorphNotes or DorphTools
- **THEN** the Pewdysseus modal is about 96 percent of the viewport width and height
- **AND** it is not limited to about 1200 pixels

### Requirement: Closing returns to the same chat
Closing the modal, including by the close control or the overlay, MUST return the operator to the same chat. The modal MUST expose an accessible name for Pewdysseus and an accessible close control.

#### Scenario: Close the modal
- **WHEN** the operator closes the Pewdysseus modal
- **THEN** the chat that was open is still the chat on screen
- **AND** the Pewdysseus frame is not left visible

### Requirement: The frame waits on a dark surface
While the modal is open and the Pewdysseus UI has not finished loading, the modal body MUST show a dark background and a visible loading indicator. The modal body MUST NOT use a white background during that wait. Opening the modal again MUST show that loading state until the UI finishes loading again.

#### Scenario: First open while the UI is still starting
- **WHEN** the operator opens Pewdysseus before the embedded UI has loaded
- **THEN** the modal body is dark and shows a loading indicator
- **AND** the body is not a white frame

### Requirement: A down workspace shows a failure state
If the Pewdysseus UI cannot be loaded, the modal MUST show a visible error that names how to start Pewdysseus. The rest of Dorph AI MUST keep working. The frame request MUST NOT attach the Dorph session token or the Dorph session cookie.

#### Scenario: Pewdysseus is not running
- **WHEN** the operator opens Pewdysseus and the workspace UI does not load
- **THEN** the modal shows an error instead of a blank white frame
- **AND** Dorph chat remains usable after the modal is closed
- **AND** the frame URL does not carry the Dorph session token
