# Proposal

## Why

After ScholarForge saves a structure and builds the writing plan, the panel the operator is using still only offers Save edits and Confirm & build plan. Document generation is a small toolbar control, "4. Generate", that stays disabled until the plan is stored and looks like the steps they already finished. The run stops with "Structure saved."

## What Changes

- When a writing plan exists, the structure footer replaces Confirm & build plan with a primary **Generate document** action that starts the existing section-by-section generation.
- The pipeline log says the plan is ready, and a status announcement says Generate document is available. Focus moves to that button.
- While generation runs, the button shows that it is working and does not start a second run. When it finishes, PDF and Markdown downloads stay on screen.
- Confirm & build plan remains the footer action until a plan exists. A failed plan build keeps Confirm available and shows the error in the pipeline log.

## Capabilities

### New Capabilities

- `scholarforge-document-generate`: After the writing plan is saved, the operator can start document generation from the structure panel and download the result.

### Modified Capabilities

- None.

## Impact

- `bk/frontend/src/pages/ScholarForge.js`. The footer is `renderStructureFooter`. Generation already exists as `handleGenerate` and `POST .../generate`, and it is gated by `finalPlan`.
- No new API. The confirm stream already stores `final_plan` and sets status `planning`.
