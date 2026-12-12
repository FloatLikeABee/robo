# Spec Delta

## Purpose

Makes signed-in Event Logs chrome match DorphNotes Obsidian and Aurora paint, without changing public respondent pages.

## ADDED Requirements

### Requirement: Operator chrome uses aurora tokens
Signed-in Event Logs screens SHALL use page `#11151B`, surface `#191F28`, text `#E5EDF5`, accent `#65D6C4`, highlight `#83B9FF`, and on-accent `#11151B`. Primary operator actions SHALL be solid mint with dark ink. They SHALL NOT use `#8b5cf6`, `#a78bfa`, `#7c3aed`, or `#e879f9` as page, accent, or highlight.

#### Scenario: Events & Info primary actions
- **WHEN** a signed-in operator opens Events & Info
- **THEN** Import and other primary actions use mint on dark ink
- **AND** the header and list sit on charcoal, not a purple slab

#### Scenario: Dark scrollbars
- **WHEN** the operator scrolls a signed-in Event Logs pane
- **THEN** the scrollbar track and thumb use charcoal and mint or ice, not violet or fuchsia glow

### Requirement: Public Event Logs pages keep their current paint
Public respondent routes SHALL keep their existing purple and violet styling. Operator retint SHALL NOT change `/f/:slug`, `/events-info/submit`, or the public submit card.

#### Scenario: Public submit
- **WHEN** an anonymous visitor opens the public Events & Info submit page
- **THEN** that page still uses its current public colors
- **AND** signed-in Events & Info still uses aurora tokens

### Requirement: Events & Info behavior stays
Retinting SHALL NOT remove search, Import, add entry, share, or delete. Event Logs SHALL remain Events & Info plus Study Notebook. `/survey-bot` SHALL still redirect to `/events-info`.

#### Scenario: No Info Sheets tab
- **WHEN** the operator views Event Logs section tabs
- **THEN** Events & Info is present
- **AND** there is no Info Sheets or AI Surveys tab
