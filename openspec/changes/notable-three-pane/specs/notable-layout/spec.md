# Spec Delta

## Purpose

Shows the Notable notebook as a sidebar, a note list, and a rendered note, in Graphite Aurora.

## ADDED Requirements

### Requirement: Three panes
The notebook MUST show three panes side by side: a sidebar, a note list, and the selected note. The sidebar MUST include All Notes, Notebooks, and Tags, each with a count of matching notes.

#### Scenario: Opened notebook
- **WHEN** the operator opens Notable and notes exist
- **THEN** the sidebar, the note list, and the selected note are all visible

### Requirement: Search filters the list
The note list MUST have a search field. Typing in it MUST limit the list to titles that contain that text.

#### Scenario: Search by title
- **WHEN** the operator types part of a note title into search
- **THEN** the list shows only titles that contain that text

### Requirement: Rendered note and edit
The main pane MUST render the selected note, including its title. An edit control MUST switch that pane to the markdown source, and saving MUST write that source back to the same file under `./data/notable`.

#### Scenario: Read then save
- **WHEN** the operator selects a note, edits its source, and saves
- **THEN** the main pane shows the rendered note and the file under `./data/notable` contains the saved source

### Requirement: Graphite Aurora
The notebook surface MUST be dark. The page background MUST be `#11151B`, the accent MUST be `#65D6C4`, and the highlight MUST be `#83B9FF`.

#### Scenario: Colors
- **WHEN** the notebook is open
- **THEN** the surface uses those three colors

### Requirement: Tutorial on an empty directory
When `./data/notable` has no notes, the notebook MUST copy in the v1.5.1 tutorial notes, including Welcome to Notable, and MUST select that welcome note.

#### Scenario: First open
- **WHEN** the operator opens Notable and `./data/notable` has no notes
- **THEN** the list includes Welcome to Notable and the main pane renders it
