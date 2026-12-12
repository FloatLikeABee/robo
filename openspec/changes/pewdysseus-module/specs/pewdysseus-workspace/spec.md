# Spec Delta

## Purpose

Hosts the full Odysseus product as Pewdysseus: same workspace capabilities, Dorph Graphite Aurora chrome, its own login, and a separate AGPL-licensed tree that does not replace Dorph.

## ADDED Requirements

### Requirement: The full workspace stays available
Pewdysseus MUST keep the Odysseus workspace areas: chat and agents, cookbook, deep research, model compare, documents, email, notes, tasks, calendar, and the extras for gallery, uploads, web search, presets, sessions, and two-factor authentication. This change MUST NOT drop one of those areas to make the embed smaller.

#### Scenario: Operator reaches a non-chat area
- **WHEN** the operator opens Pewdysseus and chooses documents, email, or calendar
- **THEN** that area is the Odysseus area under the Pewdysseus name
- **AND** it is not a link back to DorphNotes or DorphTools

### Requirement: The product name is Pewdysseus
User-visible titles, the modal title, and the workspace wordmark MUST say Pewdysseus. They MUST NOT say Odysseus. Internal upstream module paths MAY stay so the tree can track the upstream project.

#### Scenario: First screen
- **WHEN** the Pewdysseus UI finishes loading in the modal
- **THEN** the visible product name is Pewdysseus
- **AND** the Odysseus wordmark is not shown

### Requirement: Chrome uses Graphite Aurora
Pewdysseus chrome MUST use Dorph Graphite Aurora: charcoal surfaces, teal primary, ice-blue secondary. It MUST NOT keep the upstream Odysseus palette or wordmark colors. It MUST NOT follow the operator's other Dorph appearance themes. Generated documents inside Pewdysseus are out of this color rule.

#### Scenario: Default surfaces
- **WHEN** the operator views Pewdysseus chrome
- **THEN** surfaces are charcoal and the primary accent is teal
- **AND** the screen does not use the upstream Odysseus palette

### Requirement: Login stays inside Pewdysseus
Pewdysseus MUST authenticate with its own login. Network-accessible Pewdysseus MUST keep authentication enabled and MUST NOT treat localhost as an automatic bypass outside local development. A Dorph session MUST NOT sign the operator into Pewdysseus.

#### Scenario: Signed into Dorph only
- **WHEN** the operator is signed into Dorph AI and opens Pewdysseus
- **THEN** Pewdysseus asks for its own login
- **AND** the Dorph session is not accepted as that login

### Requirement: The AGPL work stays separate
The Pewdysseus program MUST remain licensed AGPL-3.0-or-later, with the upstream license and notices kept beside that program. Dorph MUST NOT vendor that code into the Dorph server binary or the proprietary Dorph frontend bundle.

#### Scenario: Distribution boundary
- **WHEN** Pewdysseus is built for this module
- **THEN** its license file is AGPL-3.0-or-later
- **AND** the Dorph server binary does not contain the Pewdysseus program

### Requirement: Dorph modules stay in place
Shipping Pewdysseus MUST NOT remove or replace Dorph chat, DorphNotes, or DorphTools. Those entries MUST still open their current surfaces.

#### Scenario: Other modules still open
- **WHEN** Pewdysseus is available from the header
- **THEN** DorphNotes still opens the DorphNotes modal
- **AND** DorphTools still opens the DorphTools workspace
- **AND** the main chat is still Dorph chat
