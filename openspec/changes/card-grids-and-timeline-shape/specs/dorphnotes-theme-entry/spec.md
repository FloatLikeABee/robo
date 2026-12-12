# Spec Delta

## Purpose

Removes the DorphNotes theme settings module so theme choice stays on the chat Appearance control.

## ADDED Requirements

### Requirement: DorphNotes has no User settings item
The DorphNotes drawer MUST NOT include User settings. Opening DorphNotes MUST NOT show a theme gallery as a module.

#### Scenario: Drawer
- **WHEN** a signed-in operator opens the DorphNotes drawer
- **THEN** User settings is absent

### Requirement: The old settings route is not a module
A visit to `/dorphdata/user-settings` MUST NOT render the theme gallery or the profile form. It MUST land on another DorphNotes screen that still exists.

#### Scenario: Old address
- **WHEN** a signed-in operator opens `/dorphdata/user-settings`
- **THEN** the theme gallery is not shown

### Requirement: Appearance still changes the theme
The Dorph AI Appearance control MUST still open the theme gallery and apply a chosen theme. Removing the DorphNotes item MUST NOT remove that control.

#### Scenario: Chat appearance
- **WHEN** the operator chooses a theme from the chat Appearance control
- **THEN** the chat uses that theme
- **AND** the choice is still available on the next visit

### Requirement: Profile fields leave with the module
First name, last name, and phone MUST NOT be edited on the removed page. Username and password MUST still be editable on DorphUtils Your account.

#### Scenario: Account password
- **WHEN** the operator opens Your account in DorphUtils
- **THEN** username and password can still be changed
