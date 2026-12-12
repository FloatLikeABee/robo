# Spec Delta

## Purpose

Opens the Notable notebook over the current Dorph AI chat and closes it without leaving that chat.

## ADDED Requirements

### Requirement: Header opens Notable
The signed-in Dorph AI header MUST offer Notable. Choosing it MUST open the notebook in a large modal over the current chat and MUST NOT navigate away from that chat.

#### Scenario: Open from the header
- **WHEN** a signed-in operator chooses Notable in the header
- **THEN** the notebook modal opens over the current chat

### Requirement: Close returns to the same chat
The modal MUST have a close control. Activating it, or pressing Escape, MUST dismiss the modal and leave the operator on the same chat.

#### Scenario: Close control
- **WHEN** the operator activates the close control
- **THEN** the modal closes and the same chat is still on screen

### Requirement: Down UI is visible
When the notebook UI is not reachable, the modal MUST stay dark and MUST show a failure that names how to start Notable. It MUST NOT show a blank frame.

#### Scenario: Notebook process is down
- **WHEN** the operator opens Notable and the notebook UI does not respond
- **THEN** the modal shows a dark failure that names how to start Notable

### Requirement: No Dorph session in the frame
The notebook frame MUST NOT receive `userspanel_token` or the Dorph session cookie. When the Dorph page host is localhost, 127.0.0.1, or ::1, the frame host MUST be that same host.

#### Scenario: Localhost page
- **WHEN** Dorph is open on localhost and the operator opens Notable
- **THEN** the frame host is localhost and the frame URL has no `userspanel_token`
