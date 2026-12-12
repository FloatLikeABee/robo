# Spec Delta

## Purpose

Keeps the Assistants and RAG columns aligned by not drawing a title row when the module has no title.

## ADDED Requirements

### Requirement: No empty title bar
When a module shell is rendered with an empty title and no help text, it MUST NOT render a title row. A module that passes a title MUST still show that title.

#### Scenario: Assistants column
- **WHEN** the Assistants screen renders the left column without a title
- **THEN** that column does not include an empty heading row

#### Scenario: Titled module
- **WHEN** a module shell is rendered with a non-empty title
- **THEN** the title is still shown

### Requirement: Document title
The Assistants app document title and manifest name MUST be Assistants. They MUST NOT say DorphTools.

#### Scenario: Browser tab
- **WHEN** the Assistants app is opened
- **THEN** the document title is Assistants
