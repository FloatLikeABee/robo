# Proposal

## Why

AI assist opens as a tall dialog, but the page inside it is a short card on a purple and cyan gradient. The answer box can be dragged taller, Skip, Enough, and Next sit against that box, and the dialog title uses a different color from the page.

## What Changes

- The assist page fills the dialog. The thread uses the space above a composer that stays at the bottom.
- The answer box has a fixed height and cannot be resized. At least 16px separates it from Skip, Enough, and Next.
- The page background is the same flat dark as the dialog. Suggestion, question, and draft cards share one accent border. The radial gradient, the violet border, and the mint accent leave the chrome.
- In Notes & TODOs the dialog title is the only "AI assist" heading. The page does not repeat it. The title, Cancel, and Use this use the same ink and accent as the page.
- The interview, Enough, and the draft rules do not change.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `note-ai-grill`: The assist chrome fills the dialog, uses one accent on a flat dark background, and gives the answer box a fixed height with space above the buttons.

## Impact

- `dorph/grill/app.html` layout and colors.
- `dorph/frontend/src/components/notesTodos/GrillModal.jsx` title color and iframe fit.
- No model, API, or draft-text changes.
