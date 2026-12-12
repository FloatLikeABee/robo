# Spec Delta

## ADDED Requirements

### Requirement: Chat markdown follows the operator theme
Assistant markdown rendered in Dorph AI chat MUST use a sans-serif font stack and the active operator appearance theme. When Arctic Silver is active, the chat MAY use a light background. The markdown SHALL NOT keep Graphite Aurora colors after another theme is selected.

#### Scenario: Assistant markdown on Graphite Aurora
- **WHEN** Graphite Aurora is active and Dorph AI renders an assistant markdown reply
- **THEN** the markdown block uses a sans-serif font stack
- **AND** it uses Graphite Aurora text and surface tokens

#### Scenario: Assistant markdown on Arctic Silver
- **WHEN** Arctic Silver is active and Dorph AI renders an assistant markdown reply
- **THEN** the markdown block uses a sans-serif font stack
- **AND** it sits on Arctic Silver light surfaces
- **AND** primary text remains dark enough to read

### Requirement: Generated documents ignore the operator appearance theme
HTML documents Dorph generates for stories, research, timelines, case tasks, and project documents MUST keep the Graphite Aurora dark overlay when the operator has selected a different appearance theme, including Arctic Silver.

#### Scenario: Operator uses Arctic Silver
- **WHEN** Arctic Silver is the active appearance theme and Dorph renders a story or research HTML document
- **THEN** the document page is still dark Graphite Aurora
- **AND** body text is still light

## REMOVED Requirements

### Requirement: Chat markdown stays dark and sans
**Reason**: Operator appearance now includes Arctic Silver, a light scheme. Chat markdown must follow the selected theme instead of forcing Graphite Aurora dark.
**Migration**: Use "Chat markdown follows the operator theme". Generated HTML documents remain dark Graphite Aurora under "Generated documents ignore the operator appearance theme".
