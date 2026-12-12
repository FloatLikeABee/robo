# Spec Delta

## Purpose

Lets a signed-in operator highlight words and leave transparent sticky comments on HTML and rendered notes in DorphNotes, Study Notes, and Events & Info, without changing the stored document or a public page.

## ADDED Requirements

### Requirement: Highlight uses one of at least ten colors
The operator SHALL highlight a selected word range with one color chosen from a palette of at least ten visually distinct colors. Each highlight fill MUST be translucent so the underlying text stays readable on the dark surface.

#### Scenario: Apply a highlight
- **WHEN** the operator selects one or more words in a supported reading surface and chooses a palette color
- **THEN** those words show that color as a translucent highlight

#### Scenario: Empty selection does nothing
- **WHEN** the operator chooses a highlight color with no words selected
- **THEN** no highlight is created

### Requirement: Sticky comment anchors to a highlight or a line
The operator SHALL attach a text comment to a highlighted word range, or to a numbered line on Study Notes. The comment panel MUST use a translucent background, not an opaque fill, and MUST stay visually tied to its anchor.

#### Scenario: Comment on highlighted words
- **WHEN** the operator adds a comment on a highlighted range and types a note
- **THEN** a translucent comment panel appears beside that range and shows the note

#### Scenario: Comment follows its anchor
- **WHEN** the operator scrolls the document
- **THEN** the comment panel remains aligned with its anchor rather than staying fixed to the viewport

### Requirement: Study Notes show line numbers
The Study Notes editor SHALL show a line number for each visual line of the note body, in a gutter beside the text, and the numbers SHALL stay aligned with those lines while the note scrolls.

#### Scenario: Numbers match wrapped lines
- **WHEN** a study note is open and a paragraph wraps onto more than one visual line
- **THEN** each visual line has its own number in the gutter

#### Scenario: Comment a numbered line
- **WHEN** the operator adds a comment on line number N
- **THEN** the comment anchor is line N and the panel shows that line number

### Requirement: Events and Info detail accepts the same marks
The rendered Events & Info detail SHALL offer the same word highlight palette and the same translucent sticky comments as DorphNotes HTML previews.

#### Scenario: Highlight event detail
- **WHEN** the operator selects words in an open event's rendered detail and applies a palette color
- **THEN** those words are highlighted and the operator can attach a translucent comment

### Requirement: Annotations belong to the operator and the record
The system SHALL store each highlight and comment for the signed-in operator and the record being read. Another operator MUST NOT see those annotations. Reloading the same record MUST restore them.

#### Scenario: Reload restores marks
- **WHEN** the operator highlights words, adds a comment, leaves the record, and opens it again
- **THEN** the same highlight and comment are shown

#### Scenario: Other operator sees a clean document
- **WHEN** a different signed-in operator opens the same record
- **THEN** the first operator's highlights and comments are not shown

### Requirement: Annotations stay out of the document and public pages
The system MUST NOT write highlight or comment markup into the stored HTML, markdown, or study-note body. A public published page MUST NOT include operator annotations.

#### Scenario: Stored HTML is unchanged
- **WHEN** the operator adds a highlight and a comment on a generated HTML preview
- **THEN** the record's stored HTML does not contain that comment text or highlight markup

#### Scenario: Public page is unmarked
- **WHEN** an unauthenticated caller opens the published page for that record
- **THEN** the page does not show the operator's highlights or comments

### Requirement: Removing a highlight removes its comment
Deleting a highlight SHALL also delete the comment anchored to that highlight. Deleting a comment SHALL leave the highlight in place.

#### Scenario: Delete the highlight
- **WHEN** the operator deletes a highlight that has a comment
- **THEN** both the highlight and the comment are gone

#### Scenario: Delete only the comment
- **WHEN** the operator deletes the comment and keeps the highlight
- **THEN** the highlight remains and the comment panel is gone
