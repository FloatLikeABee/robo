# Design

## Context

See proposal.md. `renderStructureFooter` in `bk/frontend/src/pages/ScholarForge.js` always renders Save edits, the notes field, and Confirm & build plan. `handleGenerate` already calls `runStream('generate')`, and the toolbar button is `disabled={isStreaming || !finalPlan}`. Confirm stores `final_plan` and sets status `planning`, which `syncFromProject` maps to the Generate stepper step.

## Goals / Non-Goals

**Goals:**

- Put the next action in the footer the operator is looking at.
- Reuse `handleGenerate`. Do not add an API.

**Non-Goals:**

- Auto-starting generation when the plan returns. The run can take many minutes.
- A new wizard page.
- Changing how sections are written.

## Decisions

1. **Swap the footer primary button.** If `finalPlan` is set, render Generate document and call `handleGenerate`. Otherwise keep Confirm & build plan.
   - Alternative: only restyle the toolbar "4. Generate" button. Rejected. That control is already on screen in the screenshot and is still missed, because it sits with Prepare, Clarify, and Structure.
   - Alternative: start generation inside `handleConfirmStructure` when the plan event arrives. Rejected. The operator asked for a button after the plan, and generation is too long to start without a click.

2. **Say it in the log.** On the `plan` event, append "Writing plan ready." The current log ends at "Structure saved." or the heartbeat lines, so the operator cannot tell the plan finished.

3. **Focus and status.** A `role="status"` line announces the plan and the generation state. After the swap, focus the Generate document button. The notes field gets a real label, "Confirmation notes (optional)", not only a placeholder.

4. **Disabled while streaming.** The same `isStreaming` flag already blocks a second `runStream`. The footer button uses it too.

## Risks / Trade-offs

- [Plan event arrives and then `syncFromProject` loads a project with an empty `final_plan`] → The button would flip back to Confirm. Mitigation: only replace `finalPlan` when the fetched project includes one, which the current `if (p.final_plan)` already does.
- [Focus moves while the operator is still typing notes] → The swap happens when the plan event arrives, after they clicked Confirm, not on each keystroke.

## Migration Plan

Frontend only. Reload the AI tools UI. Rollback is reverting the footer change.
