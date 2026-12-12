# Spec Delta

## MODIFIED Requirements

### Requirement: Big-note generate stays on the idea
When Dorph asks a model to write a big note from an idea, the prompt MUST tell the model to use only facts named in the idea and MUST forbid inventing features, products, agent types, or capabilities the idea does not name. When the idea fits one model call, the prompt MUST include the idea text. When the idea is larger than one call and within the source ceiling, the prompt MUST include a shorter digest of that idea instead of the full text.

#### Scenario: Idea-grounded prompt
- **WHEN** Dorph builds the big-note generate prompt for an idea that fits one model call
- **THEN** the prompt includes the idea text
- **AND** it forbids inventing features not in the idea

#### Scenario: Oversized idea is a shorter digest
- **WHEN** the idea is larger than one model call and within the source ceiling
- **THEN** the generate prompt includes a digest shorter than the idea
- **AND** the prompt does not include the full idea
- **AND** it still forbids inventing features not in the idea

### Requirement: Big notes have a minimum depth
A generated big note MUST have at least three `##` sections with body text under them. The generate prompt MUST ask for that depth. A one-paragraph reply MUST be expanded from the source material in the prompt (the idea, or its digest when the idea was condensed) so the stored markdown is not a single paragraph.

#### Scenario: Prompt asks for sections
- **WHEN** Dorph builds the big-note generate prompt
- **THEN** the prompt requires at least three `##` sections

#### Scenario: One paragraph is expanded
- **WHEN** the model returns a single paragraph about the idea
- **THEN** the stored markdown has at least three `##` headings
- **AND** the headings or body still use words from the source material in the prompt

### Requirement: Heading count ignores ###
A big note is thin unless it has at least three line-start `## ` headings. `###` headings MUST NOT count. If the note is still thin after one regenerate, Dorph MUST append deterministic `##` sections built from the source material in the prompt (the idea, or its digest when the idea was condensed).

#### Scenario: Two ## and many ### is still thin
- **WHEN** the markdown has `## Introduction`, `## Key Milestones`, and several `###` headings
- **THEN** the stored markdown has at least three `## ` headings
