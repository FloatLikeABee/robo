# Spec Delta

## Purpose

Pages stick notes as a short grid so the wall of notes stays scannable and each note stays large enough to read.

## ADDED Requirements

### Requirement: Desktop stick notes are four across and twenty per page
On the desktop DorphNotes width, stick notes MUST show 4 cards on each row and 20 cards on each page. The pager MUST be centered under the grid.

#### Scenario: Twenty-first note
- **WHEN** the operator has 21 stick notes and opens the first page on a desktop width
- **THEN** the page shows 20 cards in 4 columns
- **AND** the next control opens the remaining card

### Requirement: Phone stick notes are two across and ten per page
At about 390px width, stick notes MUST show 2 cards on each row and 10 cards on each page. A card MUST remain tappable. The pager MUST stay centered.

#### Scenario: Phone page
- **WHEN** the operator opens stick notes at about 390px width with more than 10 notes
- **THEN** the first page shows 10 cards in 2 columns
- **AND** there is no horizontal page scroll

### Requirement: Stick-note search resets the page
The existing search MUST filter the notes and MUST show page 1 of the matches. A search that matches nothing MUST show the empty state and MUST NOT delete notes.

#### Scenario: Search then clear
- **WHEN** the operator searches for a title that matches one note and then clears the search
- **THEN** the single match is shown during the search
- **AND** clearing the search returns the full set on page 1
