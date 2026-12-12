# Spec Delta

## Purpose

After ScholarForge has a saved writing plan, the structure panel offers document generation in the same footer the operator just used, and the finished document stays downloadable.

## ADDED Requirements

### Requirement: Generate document replaces confirm
When a ScholarForge project has a writing plan, the structure footer MUST show a primary action named Generate document and MUST NOT show Confirm & build plan as that primary action. Before a writing plan exists, the footer MUST keep Confirm & build plan and MUST NOT start document generation.

#### Scenario: Plan ready shows Generate document
- **WHEN** the writing plan has been saved for the open project
- **THEN** the structure footer shows Generate document and does not show Confirm & build plan as the primary action

#### Scenario: No plan keeps confirm
- **WHEN** the project has a structure and no writing plan
- **THEN** the structure footer shows Confirm & build plan and does not start document generation

### Requirement: Generate document runs the existing generation
Choosing Generate document MUST start the project's section-by-section generation once. A second activation while that run is in progress MUST NOT start another run. The pipeline log MUST say the writing plan is ready when the plan is saved, and MUST include a generation error if the run fails.

#### Scenario: One run at a time
- **WHEN** the operator chooses Generate document and generation is already running
- **THEN** no second generation starts

#### Scenario: Failure is in the log
- **WHEN** document generation fails
- **THEN** the pipeline log includes the error and the document downloads are not shown as ready

### Requirement: Completion stays announced and downloadable
When generation finishes, PDF and Markdown downloads MUST remain visible. The page MUST announce that the writing plan is ready and that generation has started and finished, not only by a color change or a toast that disappears on a timer. When the footer swaps to Generate document, focus MUST move to that button. The button name MUST match its visible label, including while it shows that generation is running. The optional notes field MUST have a visible label that says it is optional.

#### Scenario: Downloads remain after success
- **WHEN** generation finishes with a markdown file
- **THEN** a Markdown download stays visible, and a PDF download or Export PDF stays visible

#### Scenario: Focus lands on Generate document
- **WHEN** the footer replaces Confirm & build plan with Generate document
- **THEN** keyboard focus is on Generate document
