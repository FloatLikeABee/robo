# Proposal

## Why

The combined Assistants screen still mounts a module title row on the left even when that title is empty. The RAG column starts at its action button, so the two columns do not share a top edge.

## What Changes

- Skip the module title row when there is no title and no help text.
- Leave titled modules (Documents tabs, other bk screens that still pass a title) unchanged.
- Rename the Assistants app document title and manifest name from DorphTools to Assistants.

## Capabilities

### New Capabilities

- `assistants-shell-row`: The Assistants split does not render an empty title bar.

### Modified Capabilities

- None.

## Impact

- `bk/frontend/src/components/ModuleShell.js`
- Assistants left column only. No API or data change.
