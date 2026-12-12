# Spec Delta

## Purpose

Gives a signed-in Event Logs operator a personal notebook beside Events & Info for writing, searching, and keeping notes over time.

## ADDED Requirements

### Requirement: Study Notebook is a sibling of Events & Info
Event Logs SHALL offer Study Notebook next to Events & Info in the same header. The workspace SHALL stay inside the existing Event Logs embed. DorphNotes SHALL NOT add a separate drawer item for it.

#### Scenario: Switch from the log
- **WHEN** the operator is on Events & Info and opens Study Notebook
- **THEN** the same Event Logs chrome shows the notebook workspace
- **AND** Events & Info remains a tab

#### Scenario: Embed path
- **WHEN** DorphNotes opens Event Logs
- **THEN** the embed is still the Event Logs origin
- **AND** Study Notebook is a route inside that app, not a third iframe

### Requirement: Personal notebooks and notes
A signed-in operator SHALL create, rename, and delete notebooks, and create, rename, and delete notes inside a notebook. Each row SHALL belong to the verified session subject. Another operator SHALL get not-found for a foreign id, with no title or body.

#### Scenario: Own notebook
- **WHEN** the operator creates a notebook and a note
- **THEN** both appear in their list with created and updated times
- **AND** a later rename or delete affects only those rows

#### Scenario: Foreign note
- **WHEN** a request uses another user's note id
- **THEN** the API returns the same not-found as a missing id
- **AND** the body is not included

### Requirement: Default notebook without forced taxonomy
A first visit SHALL land in a usable notebook without asking the operator to design a folder tree. Notebooks SHALL be the only grouping. Nested folders SHALL NOT be required.

#### Scenario: First open
- **WHEN** the operator opens Study Notebook with no notebooks yet
- **THEN** the app creates or selects a default notebook so they can write immediately

### Requirement: Search, pin, and recents
The operator SHALL search titles and note text across their notebooks. They SHALL pin a note or notebook. The list SHALL include recently updated notes.

#### Scenario: Search
- **WHEN** the operator types a query that matches a note body
- **THEN** that note appears in results
- **AND** notes owned by someone else do not

#### Scenario: Pin and recents
- **WHEN** the operator pins a note and edits another
- **THEN** the pinned note stays in Favorites
- **AND** the edited note appears in Recents

### Requirement: Comfortable editor with autosave
The note canvas SHALL support headings, paragraphs, lists, quotations, code blocks, links, and basic inline formatting. Changes SHALL autosave. The UI SHALL show a clear save status. Autosave SHALL NOT wipe the note when a save fails.

#### Scenario: Typing
- **WHEN** the operator types in an open note
- **THEN** the save status moves from unsaved to saved after a successful autosave
- **AND** a reload shows the last saved body

#### Scenario: Failed save
- **WHEN** autosave fails
- **THEN** the editor keeps the unsaved text
- **AND** the status shows that it is not saved

### Requirement: Unauthenticated access is refused
Study Notebook pages and APIs SHALL require a valid Dorph session. A missing or invalid bearer SHALL be unauthorized. Client identity headers SHALL NOT select the owner.

#### Scenario: No session
- **WHEN** a request has no valid session
- **THEN** the API rejects it
- **AND** no notebook titles or bodies are returned

### Requirement: English dark writing layout
Study Notebook SHALL be English and dark-only. On a phone the note canvas SHALL remain usable: lists collapse or stack, and the editor is not covered by chrome.

#### Scenario: Phone
- **WHEN** the operator opens a note at about 390px width
- **THEN** they can reach notebooks, the editor, and create-note
- **AND** the layout stays dark with English labels
