# Spec Delta

## Purpose

Makes Documents a ScholarForge card catalog that opens the project editor in a wide right drawer.

## ADDED Requirements

### Requirement: Documents shows ScholarForge only
The Documents screen MUST show ScholarForge projects and MUST NOT show an Articles tab or an Articles panel.

#### Scenario: Open Documents
- **WHEN** the operator opens Documents
- **THEN** the ScholarForge projects are shown
- **AND** there is no Articles tab

### Requirement: Article profiles are kept
Removing the Articles panel MUST NOT delete stored article profiles.

#### Scenario: Hidden profiles remain
- **WHEN** article profiles already exist and the operator opens Documents
- **THEN** those profiles are not shown
- **AND** they are still stored

### Requirement: Projects are a paged card grid
ScholarForge projects MUST appear as small cards in a grid with a header, a search field, and a centered pager. Search MUST filter the projects and show page 1. Cards MUST NOT stretch to fill an empty page.

#### Scenario: Search a project
- **WHEN** the operator searches for one project's title
- **THEN** only matching project cards are shown
- **AND** the pager is on page 1

### Requirement: A project opens in a wide right drawer
Choosing a project card, or creating a project, MUST open the editor in a right drawer. The drawer MUST be at least the smaller of 960 pixels and the full viewport width. Closing the drawer MUST return to the same card page. The editor MUST still require the fields ScholarForge already requires before a project can be saved.

#### Scenario: Open and close
- **WHEN** the operator opens a project card and then closes the drawer
- **THEN** the editor was wide enough to use
- **AND** the card grid is on the same page as before

#### Scenario: Incomplete project
- **WHEN** the operator creates a project and leaves a required field empty
- **THEN** save stays unavailable
- **AND** the drawer stays open
