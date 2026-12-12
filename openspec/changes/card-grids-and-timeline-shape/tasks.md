# Tasks

## 1. Assistants and RAG card pages

- [x] 1.1 Replace the assistant list with a small-card grid, header, search, and centered pager in the Assistants modal, and verify a single card stays the same size as a card on a full page.
- [x] 1.2 Replace the RAG table with the same grid pattern, and verify search on one grid does not change the other grid's page.
- [x] 1.3 Hide a nameless assistant row and keep delete off a protected RAG card, and verify both with a fixture list.

## 2. Stick note pages

- [x] 2.1 Page stick notes at 4 columns and 20 per page on the desktop notes width, with the existing search resetting to page 1, and verify 21 notes put one card on page 2.
- [x] 2.2 At about 390px, page stick notes at 2 columns and 10 per page, and verify there is no horizontal page scroll.

## 3. Timeline event entry

- [x] 3.1 Add nullable `events_json` on `timeline` when the column is missing, and verify an old row still loads with the column null.
- [x] 3.2 Accept a manual save of title, description, and ordered `{time, detail}` events, render markdown and HTML from that order, and verify a timeline test round-trips three events.
- [x] 3.3 Parse `{title; description; time range - [1. time - detail; ...]}` into the form without saving, and verify a two-event paste is editable before save.
- [x] 3.4 Change AI create to require `{title, description, events}`, render that shape, and split unstructured source into paragraph details with time `—`. Update `timeline_condense_test.go` and verify it passes.
- [x] 3.5 Leave a pre-existing markdown timeline unchanged until the operator saves an edit, and verify a read does not write the row.

## 4. ScholarForge card drawer

- [x] 4.1 Remove the Articles tab and panel from Documents without deleting stored article profiles, and verify Documents shows no Articles tab.
- [x] 4.2 Show ScholarForge projects as a searched, paged small-card grid, and verify a title search stays on page 1.
- [x] 4.3 Open a project and a new project in a right drawer at least `min(960px, 100vw)` wide, keep the current required fields, and verify closing the drawer returns to the same card page.

## 5. DorphNotes theme entry

- [x] 5.1 Remove the User settings drawer item and redirect `/dorphdata/user-settings` to `/dorphdata/case-tasks`, and verify the theme gallery is not on that route.
- [x] 5.2 Leave the chat Appearance control able to apply and restore a theme, and verify a chosen theme is still the theme on the next visit.

## 6. Notability label

- [x] 6.1 Rename the header control, modal title, and close control to Notability in English and Chinese, and verify the strings no longer say Notable.
- [x] 6.2 Leave port 7021, `./data/notable`, and the three-pane layout in place, and verify existing notes still list after the rename.

## 7. Agent notes card grid

- [x] 7.1 Replace the large split agent-notes modal with a smaller card grid and centered pager (8 cards on desktop, 4 at about 390px), and verify the chat address does not change.
- [x] 7.2 Open a card in a dark lined-notebook modal that shows title, time, status, and body, and verify Escape closes the notebook and leaves the cards open.
- [x] 7.3 Keep the current owner checks, empty copy, and error copy, and verify another user's note is still absent.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
