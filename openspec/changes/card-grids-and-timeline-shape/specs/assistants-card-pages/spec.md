# Spec Delta

## Purpose

Shows assistants and RAG collections as small paged cards so a long catalog does not become one tall scrolling pane.

## ADDED Requirements

### Requirement: Assistants and RAG are separate card grids
The Assistants modal MUST show assistants in one card grid and RAG collections in another. Each grid MUST show only its own records.

#### Scenario: Both grids are visible
- **WHEN** a signed-in operator opens Assistants and both catalogs have records
- **THEN** assistant cards and RAG cards are both on screen
- **AND** an assistant does not appear in the RAG grid

### Requirement: Each grid has a header and a search
Each grid MUST have a header bar with its name and a search field. Search MUST filter that grid only and MUST show page 1 of the filtered set. Clearing the search MUST restore the unfiltered set on page 1.

#### Scenario: Search stays in one grid
- **WHEN** the operator types a query that matches one assistant and no RAG collection
- **THEN** the assistant grid shows that assistant
- **AND** the RAG grid is unchanged

#### Scenario: Empty search result
- **WHEN** the query matches nothing in a grid
- **THEN** that grid shows an empty state
- **AND** the pager does not offer another page

### Requirement: Each grid uses a centered pager
Each grid MUST page its cards and MUST center the pager under that grid. The pager MUST show the current page and the page count, and MUST move one page at a time. The first page MUST NOT offer a previous page. The last page MUST NOT offer a next page. Deleting the last card on a page MUST show the previous page when one exists.

#### Scenario: Next page
- **WHEN** a grid has more cards than one page and the operator chooses next
- **THEN** the following page of that grid is shown
- **AND** the other grid stays on its current page

### Requirement: Cards stay small and fill the region
Cards MUST stay a small fixed size. The page MUST hold as many of those cards as fit the grid's width and height. A short page MUST NOT stretch the remaining cards to fill the empty space.

#### Scenario: One card
- **WHEN** a grid has a single card
- **THEN** that card is the same size as a card on a full page
- **AND** the rest of the grid is empty

### Requirement: A nameless row is not a card
A record with no visible name MUST NOT be rendered as a card. A card that is shown MUST show its name and its actions.

#### Scenario: Blank assistant
- **WHEN** the catalog contains an assistant row with no name
- **THEN** that row is absent from the grid

### Requirement: Protected RAG collections cannot be deleted
A RAG collection marked protected MUST appear in the RAG grid and MUST NOT offer delete.

#### Scenario: Protected collection
- **WHEN** the RAG grid shows a protected collection
- **THEN** its card has no delete control
- **AND** an unprotected collection on the same page still has delete
