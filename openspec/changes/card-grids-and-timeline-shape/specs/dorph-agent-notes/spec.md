# Spec Delta

## MODIFIED Requirements

### Requirement: List and detail stay readable on a phone and on a desktop
At about 390px width and at a desktop width, the card grid and the notebook MUST fit the layout width and wrap long text. The list MUST be cards in a grid with a centered pager, not a side-by-side pane. Opening a card MUST open that note's body in a second modal with a lined-paper background. Closing the notebook MUST return to the cards. An empty list MUST explain that agents post notes for the signed-in user. A failed load MUST show the error and an empty grid. The card modal MUST be smaller than the chat, stay dark, clear the safe areas, and MUST NOT replace the chat with a separate page. The notebook MUST show the title, time, status, and body.

#### Scenario: Phone width
- **WHEN** the human browses the cards and opens a note at about 390px width
- **THEN** the title, time, status, and body are readable without a horizontal page scroll
- **AND** a control returns to the cards

#### Scenario: Desktop width
- **WHEN** the human browses the cards and opens a note at a desktop width
- **THEN** the cards stay in the smaller modal
- **AND** the notebook modal shows the body on lined paper

#### Scenario: Empty list
- **WHEN** the signed-in user has no agent notes
- **THEN** the view explains that agents post notes under this account

#### Scenario: Failed load
- **WHEN** the list request fails
- **THEN** the view shows the error
- **AND** it does not show note cards

### Requirement: Agent notes opens over the chat
The header and the more menu MUST open the agent-notes view as a smaller card-grid modal over the current chat. That action MUST NOT navigate away from the chat. Escape and a close control MUST dismiss the top modal: the notebook when it is open, otherwise the card modal. Focus MUST move into the modal that opens and return to the control that opened the card modal when the card modal closes. A signed-in visit to the agent-notes path MUST land in the chat with the card modal open.

#### Scenario: Menu opens the modal
- **WHEN** a signed-in human chooses Agent notes from the header or the more menu
- **THEN** the card grid opens over the current chat
- **AND** the chat address does not change to a separate agent-notes page

#### Scenario: Dismiss
- **WHEN** the notebook is open and the human presses Escape
- **THEN** the notebook closes
- **AND** the card grid remains open

#### Scenario: Dismiss the cards
- **WHEN** the card grid is open, the notebook is closed, and the human presses Escape or the close control
- **THEN** the card modal closes
- **AND** focus returns to the control that opened it

#### Scenario: Signed-in deep link
- **WHEN** a signed-in human opens the agent-notes path
- **THEN** the chat is showing
- **AND** the agent-notes card modal is open
