# Design

## Context

See proposal.md. `ModuleShell` always rendered the title `Box`, including when `AssistantManager` passes `title=""`. The RAG column does not use that row, so the columns started at different heights.

## Goals / Non-Goals

**Goals:**

- Drop the title row only when both title and help text are empty.

**Non-Goals:**

- A new layout for RAG cards.
- Removing `ModuleShell` from titled screens.

## Decisions

### 1. Gate the existing row

Wrap the title `Box` in `title || helpText`. No new component. The document `<title>` and manifest name are the same string the browser tab already shows, changed from DorphTools to Assistants.

Alternative: special-case Assistants only. Rejected. Any embedded module with an empty title has the same gap.

## Risks / Trade-offs

- [A caller relied on the empty row for spacing] → The row was blank. The content box still has its top padding.

## Open Questions

None.
