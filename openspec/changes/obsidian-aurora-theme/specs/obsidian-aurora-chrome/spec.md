# Spec Delta

## Purpose

Gives operator chrome one Obsidian & Aurora look: charcoal surfaces, mint primary, ice-blue secondary, restrained 1px edges, and no saturated purple glass.

## ADDED Requirements

### Requirement: Operator tokens are Obsidian and Aurora
Twilight operator tokens SHALL use page `#11151B`, surface `#191F28`, elevated `#242D38`, border `#34404D`, text `#E5EDF5` and `#91A0B1`, accent `#65D6C4`, and secondary `#83B9FF`. They SHALL NOT use `#8b5cf6`, `#e879f9`, or `#221c34` as page, accent, or highlight.

#### Scenario: Chat highlight is mint not fuchsia
- **WHEN** an operator inspects twilight chat highlight and accent tokens
- **THEN** primary accent is `#65D6C4`
- **AND** the second accent is `#83B9FF`
- **AND** those tokens are not `#8b5cf6` or `#e879f9`

### Requirement: Accents are sparse
Mint and ice-blue SHALL mark primary actions, selected state, links, and focus. They SHALL NOT fill large message bubbles, session tiles, or page backgrounds. Primary filled buttons SHALL be solid mint, not a purple or multi-stop gradient.

#### Scenario: Primary action
- **WHEN** an operator sees the main send or confirm control
- **THEN** that control is solid `#65D6C4` with dark ink
- **AND** it is not a purple gradient

### Requirement: Borders are one pixel without glow
Selected session tiles, assistant frames, and the composer SHALL use a 1px edge from the token set. They SHALL NOT use a 2px glowing border.

#### Scenario: Selected session
- **WHEN** a chat session is selected
- **THEN** its edge is 1px `#65D6C4`
- **AND** it does not use a 2px fuchsia or purple glow

### Requirement: Chat messages stay readable
User messages SHALL sit on elevated charcoal with restrained ice-blue differentiation. Assistant messages SHALL sit on the surface token with a quiet border. Body text SHALL meet WCAG 2.1 AA against those surfaces.

#### Scenario: Long transcript
- **WHEN** an operator reads a mixed user and assistant thread
- **THEN** both message types use light ink on charcoal
- **AND** neither is a large saturated color slab

### Requirement: Composer uses a quiet focus ring
The chat composer SHALL use a 1px `#34404D` rest border and a 1px `#65D6C4` focus border. Disabled and sending states SHALL stay visually distinct without a glow.

#### Scenario: Focus the composer
- **WHEN** the operator focuses the message field
- **THEN** the composer edge is 1px mint
- **AND** the send control still shows enabled or disabled from its label or state, not color alone

### Requirement: Knowledge pane matches the shell
Notes & TODOs and Context & Knowledge SHALL use the same page, surface, and border tokens as chat. The pane SHALL keep both tabs and SHALL NOT add a Files tab.

#### Scenario: Open knowledge
- **WHEN** the operator opens Context & Knowledge
- **THEN** the pane background is the page or surface token
- **AND** Notes & TODOs remains available
- **AND** there is no Files tab

### Requirement: Notes lists stay bento on charcoal
Timelines, Stories, and Research left lists SHALL remain stacked bento tiles. Tile faces SHALL use elevated `#242D38` on page `#11151B`. Selected tiles SHALL use a 1px mint edge.

#### Scenario: Open Timelines
- **WHEN** an operator opens Timelines with at least one item
- **THEN** each item is a charcoal tile with the page showing through the gap
- **AND** the selected tile has a 1px `#65D6C4` edge

### Requirement: Stick notes use charcoal faces
Stick notes SHALL use charcoal or elevated faces with `#E5EDF5` ink. Title bars MAY use mint or ice-blue dark enough for that ink. They SHALL NOT use yellow, orange, cyan, or saturated purple paper.

#### Scenario: Stick note grid
- **WHEN** an operator opens Stick notes
- **THEN** each note is a dark charcoal tile with light ink
- **AND** faces are not yellow, orange, cyan, or violet paper

### Requirement: Public forms stay
Public Event Logs submit cards SHALL keep their existing public-form colors. This retint SHALL apply to operator chrome, not the public form.

#### Scenario: Public form unchanged
- **WHEN** a visitor opens a public Event Logs form
- **THEN** the card is not restyled to Obsidian & Aurora operator tokens
