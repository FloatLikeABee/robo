# Spec Delta

## Purpose

Cover the Dorph AI composer while a reply is in flight, and let the operator cancel that reply, hold the next draft until it finishes, or stop it and send the draft joined to the question that was running.

## ADDED Requirements

### Requirement: Waiting cover replaces send
While a Dorph AI reply is in flight, the composer MUST show a waiting cover in place of the normal send control. The cover MUST say that the assistant is still responding. The operator MUST still be able to type the next draft in the composer field. The normal send control MUST NOT accept a new message while the reply is in flight.

#### Scenario: Cover appears when a reply starts
- **WHEN** the operator sends a message and the reply has not finished
- **THEN** the composer shows a waiting cover that names the waiting state, and the draft field remains editable

#### Scenario: Cover leaves when the reply ends
- **WHEN** the in-flight reply finishes or is aborted and nothing else is waiting to send
- **THEN** the waiting cover is gone and the normal send control is available

### Requirement: Cancel aborts only the in-flight reply
Cancel MUST abort the in-flight reply and MUST NOT send another message. Text or a file already in the draft field MUST remain. Cancel MUST NOT be announced as a chat error. Escape MUST activate Cancel and MUST NOT clear the draft.

#### Scenario: Cancel keeps the draft
- **WHEN** a reply is in flight and the draft field contains text or a file, and the operator chooses Cancel
- **THEN** the in-flight reply stops, that draft is still in the field, and no new user message is sent

#### Scenario: Escape cancels
- **WHEN** the waiting cover is shown and the operator presses Escape
- **THEN** the in-flight reply stops and the draft is unchanged

### Requirement: Queue sends the draft after the current reply
Queue MUST hold one draft, including its text and at most one file. That draft MUST be sent once, after the in-flight reply finishes on its own. Choosing Queue again MUST replace the held draft. Cancel MUST NOT send the held draft. Queue and Interrupt and insert MUST stay unavailable when the draft has no text and no file.

#### Scenario: Queued draft sends after the reply
- **WHEN** a reply is in flight, the operator types a draft and chooses Queue, and that reply then finishes
- **THEN** the held draft is sent as the next message and the held slot is empty

#### Scenario: A second Queue replaces the first
- **WHEN** a draft is already held and the operator changes the field and chooses Queue again
- **THEN** only the newer draft is held

#### Scenario: Cancel does not release the queue
- **WHEN** a draft is held and the operator chooses Cancel
- **THEN** the in-flight reply stops and the held draft is not sent

### Requirement: Interrupt joins the draft to the running question
Interrupt and insert MUST abort the in-flight reply, join the current draft onto the user prompt that was being answered, and send that combined prompt immediately. The join MUST keep the earlier prompt, then the new draft. The aborted reply MUST NOT appear as a finished answer or as an error. A file on the new draft MUST go with the combined send. The file from the aborted turn MUST NOT be sent again.

#### Scenario: Interrupt sends the combined prompt
- **WHEN** the running question is "analyze my career" and the operator types "focus on the last two years" and chooses Interrupt and insert
- **THEN** the in-flight reply stops and a new request is sent whose text contains both "analyze my career" and "focus on the last two years", with the new text after the earlier text

#### Scenario: Aborted reply is not an error
- **WHEN** the operator chooses Interrupt and insert
- **THEN** the chat does not add an error message for the aborted reply

### Requirement: Waiting controls are named
Each of Cancel, Queue, and Interrupt and insert MUST have an accessible name that states the action. The waiting state MUST be a status announcement, not color alone.

#### Scenario: Actions have names
- **WHEN** the waiting cover is shown
- **THEN** Cancel, Queue, and Interrupt and insert each expose a name that matches the visible label

### Requirement: The draft keeps focus
Focus MUST stay on the draft field when the cover appears, unless the operator has moved it. When the cover is removed, focus MUST return to the draft field without discarding the draft.

#### Scenario: Focus is not taken from the draft
- **WHEN** the waiting cover appears while the operator is typing in the draft field
- **THEN** focus remains in that field and the typed text is kept

### Requirement: Waiting controls meet contrast, size, and motion
Each action MUST have a hit target at least 24 by 24 CSS pixels. Text and controls on the cover MUST meet the contrast of the surrounding chat. If the cover moves, that motion MUST be removed when the operator prefers reduced motion.

#### Scenario: Reduced motion removes the cover animation
- **WHEN** the operator prefers reduced motion and a reply starts
- **THEN** the waiting cover appears without a slide or fade
