# Spec Delta

## MODIFIED Requirements

### Requirement: Grill card is dark with accent borders
The grill page MUST paint its background as flat `#070b14` and cards with background `#111827`. Suggestion, question, and draft cards MUST use the same accent border. The page MUST NOT use a radial gradient, a violet (`#a78bfa`) card fill or border, or mint (`#34d399`) text or borders.

#### Scenario: Card chrome
- **WHEN** the grill HTML is read
- **THEN** it sets `--card` to `#111827` and the page background to `#070b14`
- **AND** the suggestion, question, and draft cards use that card background and the same accent border
- **AND** it does not set a violet (`#a78bfa`) fill or border
- **AND** it does not set a radial gradient

## ADDED Requirements

### Requirement: Assist page fills the dialog
The grill page MUST fill the iframe. The thread MUST scroll in the flexible area above the composer. The composer, with the answer box and Skip, Enough, and Next, MUST sit at the bottom of the page. The answer box MUST have a fixed height and MUST NOT be resizable. At least 16px MUST separate the answer box from those buttons.

#### Scenario: Composer sits at the bottom
- **WHEN** AI assist shows a question
- **THEN** the thread region can grow to fill the space above the composer
- **AND** Skip, Enough, and Next are at least 16px below the answer box
- **AND** the answer box is not resizable

### Requirement: One title and one accent in the dialog
When AI assist is open in Notes & TODOs, the dialog title MUST be the only "AI assist" heading. The embedded page MUST NOT repeat that heading. The dialog title, Cancel, and Use this MUST use the same light ink and the same accent as the grill page, not a separate primary color.

#### Scenario: SPA does not title the page twice
- **WHEN** the operator opens AI assist from Notes & TODOs
- **THEN** the dialog shows one "AI assist" title
- **AND** the page inside the dialog does not show a second "AI assist" heading

#### Scenario: Dialog controls match the page
- **WHEN** the AI assist dialog is open
- **THEN** the title, Cancel, and Use this use the page ink or the page accent
- **AND** they do not use a different primary color
