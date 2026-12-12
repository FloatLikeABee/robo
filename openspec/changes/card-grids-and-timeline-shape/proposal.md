# Proposal

## Why

Assistants, stick notes, Documents, and agent notes are long lists or split panes. A short card grid with a centered pager shows more of each collection without a tall scrollbar. Timelines are still free-form markdown, so a new timeline is an essay instead of a sequence of times. DorphNotes also still carries a theme settings item and a header label, Notable, that the product name should not use.

## What Changes

- **BREAKING (layout):** Assistants and RAG collections are two card grids in the existing Assistants modal. Each grid has its own header bar, search field, and centered pager. Cards stay small. The grid fills the region; it does not stretch one card to fill empty space. Search filters that grid and returns to page 1. A row with no name is not shown as a trash-only card. A protected RAG collection still cannot be deleted.
- Stick notes use the same pager. On the desktop notes width, the grid is 4 columns and 20 cards per page. At about 390px, it is 2 columns and 10 cards per page so a card stays tappable. The existing search stays.
- **BREAKING (timeline shape for new writes):** A new timeline can be entered as a title, a description, and an ordered list of events (`time` + `detail`), including by pasting `{title; description; time range - [1. time - detail; ...]}`. AI create must return that same shape. Uploaded or pasted text that does not match becomes detail paragraphs with the time placeholder `—`, never a guessed clock time. Timelines already saved stay as they are until the operator edits them.
- **BREAKING:** Documents keeps ScholarForge only. The Articles tab and its panel are removed. Stored article profiles are not deleted. ScholarForge is a card grid with a header, search, and centered pager. Opening a card, or creating a project, opens the editor in a right drawer at least `min(960px, 100vw)` wide. ScholarForge's existing required fields stay inside that drawer.
- **BREAKING:** The DorphNotes drawer item User settings is removed, and `/dorphdata/user-settings` is no longer a module. Theme choice stays on the Dorph AI Appearance control. First name, last name, and phone are no longer edited on that removed page. Username and password stay on DorphUtils Your account.
- **BREAKING (label):** The header notebook is named Notability in the control, the modal title, and the close control. The `notable/` folder, port 7021, and `./data/notable` stay. The three-pane notebook inside the modal is unchanged.
- **BREAKING (agent notes layout):** The agent-notes modal is smaller. Notes are cards in a paged grid, not a left-right pane with a vertical scrollbar. Opening a card opens a second modal styled as a lined notebook. Closing the notebook returns to the cards. Closing the cards returns to the chat. Who can read a note does not change.

## Capabilities

### New Capabilities

- `assistants-card-pages`: Paged small-card grids for assistants and for RAG collections, each with a header and search.
- `stick-note-pages`: Stick notes paged at 20 per page on desktop (4 columns) and 10 per page on a phone (2 columns).
- `timeline-event-entry`: New timelines are an ordered event list, from a structured editor, a matching paste, or AI, with a placeholder time when the source is unstructured.
- `scholarforge-card-drawer`: Documents is ScholarForge only, as a paged card grid that opens a wide right-drawer editor.
- `dorphnotes-theme-entry`: DorphNotes no longer hosts the theme settings module.
- `notability-label`: The header notebook's visible name is Notability.

### Modified Capabilities

- `dorph-agent-notes`: The list is a smaller card-grid modal, and the note body opens in a lined notebook modal. Access rules stay.

## Impact

- `bk/frontend` Assistants and RAG layout (`AssistantManager.js` and the RAG pane). Supersedes the side-by-side arrangement in the unarchived change `assistants-workspace` wherever they disagree.
- DorphNotes stick notes (`CaseTasks.js`), timelines (`Timelines.js` and the create/AI payload), Documents (`Documents.js`, Articles hidden, `ScholarForge.js`).
- DorphNotes drawer and router (`AppDrawer.js`, `appRouter.js`) for User settings.
- Header copy in `messages.js` and the Notable modal title. Does not replace `notable-three-pane`.
- Agent notes modal. Does not change the list or detail API's owner checks.
- Theme gallery remains on the chat Appearance control from `dorphai-multi-theme`.
- One leftover Contents & Data row named `ww-accept-data` is test data, not part of this change.
