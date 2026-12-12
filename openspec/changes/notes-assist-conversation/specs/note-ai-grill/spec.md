# Spec Delta

## MODIFIED Requirements

### Requirement: AI assist opens a grill before writing the body
On a note or TODO, AI assist MUST open a modal conversation when the title is non-empty. The first turn MUST show a short suggestion about that title and one question about that title. Earlier turns MUST stay visible when a later turn is shown. Existing body text MUST be context for the grill and MUST NOT be replaced until the operator confirms a draft. AI assist MUST NOT start when the title is empty.

#### Scenario: New note with a title
- **WHEN** the operator opens a new note, sets the title, and clicks AI assist
- **THEN** a modal conversation opens
- **AND** the first turn shows a suggestion about that title and a question about that title
- **AND** the note body stays empty until the operator confirms a draft

#### Scenario: Edit keeps the current body until confirm
- **WHEN** the operator clicks AI assist on a note or TODO that already has body text
- **THEN** the modal opens with that text as context
- **AND** the editor body is unchanged until the operator confirms

#### Scenario: Empty title
- **WHEN** the title is empty
- **THEN** AI assist does not open the grill and does not call the model

### Requirement: Question count follows the topic and stops at four
The grill MUST plan fewer turns for a short single-intent title and more for a longer or multi-part title. It MUST NOT plan more than four turns. The latest turn MUST ask one new question. Earlier turns MUST remain on screen. Each question MUST be about the title or an answer already given. When the model returns no on-topic question, the grill MUST still ask a question that names the title.

#### Scenario: Short title
- **WHEN** the title is a short single intent such as "buy milk"
- **THEN** the grill plans one turn

#### Scenario: Multi-part title
- **WHEN** the title is a longer or multi-part topic such as "make this dorphAI a platform for agents, actually agent notebook"
- **THEN** the grill plans more than one turn
- **AND** it plans at most four

#### Scenario: A long body does not add questions
- **WHEN** the title is a short single intent and the existing body is long
- **THEN** the grill still plans one turn

#### Scenario: Model returns a chatty plan
- **WHEN** the model returns a greeting and no question about the title
- **THEN** the question shown to the operator names the title
- **AND** the greeting is not shown as the question or the suggestion

#### Scenario: Earlier turns stay visible
- **WHEN** the operator answers the first question and a second turn appears
- **THEN** the first suggestion, question, and answer are still on screen
- **AND** the latest turn is the only one with an empty answer box

### Requirement: The operator can skip or finish early
The operator MUST be able to skip the current question or stop and write the draft immediately. A skip MUST NOT be stored as an answer. An answer that is only a stop phrase, including "enough" or "write it now", MUST finish the interview instead of being stored as an answer. Enough MUST build the draft from the title, the context, the suggestions already shown, and any answers, including when the operator has given none.

#### Scenario: Skip
- **WHEN** the operator skips the current question
- **THEN** the grill moves on without using that skip as an answer
- **AND** it does not call the model for the skip itself

#### Scenario: Finish early
- **WHEN** the operator chooses Enough, or answers with a stop phrase such as "enough, write it now"
- **THEN** the grill stops asking
- **AND** it shows a draft built from the title, the context, the suggestions already shown, and the answers given so far

#### Scenario: Enough before any answer
- **WHEN** the operator chooses Enough on the first turn without typing an answer
- **THEN** the grill shows a draft
- **AND** the draft uses the title and the suggestion already shown

#### Scenario: A longer answer is not a stop phrase
- **WHEN** the operator answers with a sentence that mentions writing but is not only a stop phrase
- **THEN** the grill stores that sentence as the answer
- **AND** it continues the interview

#### Scenario: Empty answer
- **WHEN** the operator submits an empty answer
- **THEN** the grill stays on the same question

### Requirement: Grill draft stays on the answers
The write prompt MUST tell the model to use only the title, the context, the suggestions shown, and the interview answers. It MUST keep the user's units and currency and MUST NOT invent dates or places. A draft that changes the stated currency (for example `$30,000` when the answers say `30k RMB`) or invents a weekday clock time or place that is not in the title, context, suggestions, or answers MUST be replaced with a body built from those sources.

#### Scenario: Write prompt grounds units
- **WHEN** the grill builds the write prompt
- **THEN** the prompt says to keep the user's units and currency
- **AND** it forbids inventing dates or places
- **AND** it includes the suggestions shown in the thread

#### Scenario: Dollar rewrite of RMB is discarded
- **WHEN** the answers include `30k RMB` and the model draft says `$30,000`
- **THEN** the stored draft does not contain `$30,000`
- **AND** the stored draft contains `RMB` or `30k`

## ADDED Requirements

### Requirement: Assistant turns suggest before they ask
Each assistant turn MUST include a suggestion the operator could keep in the note and at most one question. The suggestion MUST be about the title or an answer already given. It MUST NOT be a greeting or an offer of further help. When the model omits a suggestion, the turn MUST still show one sentence that names the title.

#### Scenario: First turn is not only a question
- **WHEN** AI assist opens on the title "faceless vlog"
- **THEN** the first turn shows a suggestion about a faceless vlog
- **AND** it shows one question
- **AND** the suggestion is not a greeting

#### Scenario: Missing suggestion still names the title
- **WHEN** the model returns a question and no suggestion
- **THEN** the turn still shows a sentence that names the title
- **AND** that sentence is not a greeting

### Requirement: The assist thread stays on one page
The grill page MUST render suggestions, questions, and answers as one scrolling thread in order. It MUST NOT replace that thread with only the latest question. Enough MUST be available on every question turn.

#### Scenario: Second question does not erase the first
- **WHEN** a second turn is shown
- **THEN** the first turn's suggestion and question are still in the thread
- **AND** Enough is still available

### Requirement: AI assist modal is tall
The Notes & TODOs AI assist dialog MUST be at least 70 percent of the viewport height so several turns can be seen together. The thread MUST scroll inside the dialog. The embedded page MUST NOT stay at a single-question height.

#### Scenario: Dialog opens tall
- **WHEN** the operator opens AI assist in Notes & TODOs
- **THEN** the dialog is at least 70 percent of the viewport height
- **AND** the conversation page fills that dialog

### Requirement: Model calls follow the thread
The grill MUST call the model once for each assistant turn and once when writing the draft. It MUST NOT call the model for a skip. It MUST NOT call the model more than five times in one interview.

#### Scenario: Enough on the first turn
- **WHEN** the operator chooses Enough before answering
- **THEN** the model is called for that first turn and once more to write the draft
- **AND** it is not called a third time

#### Scenario: Skip does not call the model
- **WHEN** the operator skips a question
- **THEN** no model call is made for that skip
