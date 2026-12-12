# Spec Delta

## Purpose

Turns the old DorphTools shell into one Assistants screen: assistants on the left, RAG on the right, using the Dorph AI provider.

## ADDED Requirements

### Requirement: The module is named Assistants
The Dorph AI control and the modal title MUST say Assistants in English and Chinese. They MUST NOT say DorphTools. The bk server and its port MUST stay.

#### Scenario: Open the module
- **WHEN** the operator opens the module from Dorph AI
- **THEN** the modal title is Assistants
- **AND** the embedded app does not show the word DorphTools

### Requirement: System is gone
The Assistants app MUST NOT offer a System screen, a `/status` route, or a form for provider, model, permissions, or process status.

#### Scenario: Old status URL
- **WHEN** the operator opens `/status` in the Assistants app
- **THEN** they land on the Assistants screen
- **AND** no System settings form is shown

### Requirement: Assistants and RAG share one screen
The default screen MUST show assistants on the left and RAG collections on the right. `/rag` MUST open that same screen. Assistant and RAG cards MUST be compact: one title line, a short secondary line, and no large empty help panel.

#### Scenario: Side by side
- **WHEN** the operator opens Assistants on a wide window
- **THEN** assistant cards are in the left column
- **AND** RAG collections are in the right column
- **AND** both columns are visible without a header tab switch

### Requirement: One AI provider
Assistants model calls MUST use the Dorph AI chat provider. A saved chat-provider row MUST win. With no saved row, `DORPH_AI_*` MUST be used. The Assistants UI MUST NOT contain a provider picker.

#### Scenario: Saved Dorph provider
- **WHEN** Dorph AI has a saved chat provider and the operator runs an assistant
- **THEN** the bk model call uses that provider, base URL, key, and model
- **AND** Assistants does not ask for a second provider
