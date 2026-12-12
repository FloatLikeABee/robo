# Tasks

## 1. Footer action

- [x] 1.1 Add a pure helper that returns generate when a writing plan exists and confirm otherwise. Verify a Jest test in `bk/frontend` fails before the helper and then passes for both cases. The test does not render the page, so it misses layout and focus.
- [x] 1.2 In `renderStructureFooter`, show Generate document when the helper says generate, and Confirm & build plan otherwise. Wire Generate document to `handleGenerate` and disable it while a stream is running. On the plan event, append "Writing plan ready." to the pipeline log. Verify the helper test still passes and the footer source uses the helper for that label.

## 2. Announcement and focus

- [x] 2.1 Give the notes field the visible label "Confirmation notes (optional)". When the footer swaps to Generate document, move focus to that button and announce that the plan is ready and that generation has started and finished through a status region, not a disappearing toast. Verify a source or component check that the notes field has that label and the status region exists.
