# Spec Delta

## ADDED Requirements

### Requirement: Waiting actions stay in the phone composer
While a Dorph AI reply is in flight on a portrait viewport up to 430px wide, the waiting cover MUST remain in the visible composer, including while the soft keyboard is open. Cancel, Queue, and Interrupt and insert MUST each have a hit area of at least 44 by 44 CSS pixels. The cover MUST NOT force the page to scroll horizontally.

#### Scenario: Wait actions stay above the keyboard
- **WHEN** a reply is in flight on a phone and the soft keyboard is open
- **THEN** Cancel, Queue, and Interrupt and insert are in the visible composer and each hit area is at least 44 by 44 CSS pixels

#### Scenario: The cover does not widen the page
- **WHEN** the waiting cover is shown at about 390px CSS width
- **THEN** the chat pane does not scroll horizontally because of the cover
