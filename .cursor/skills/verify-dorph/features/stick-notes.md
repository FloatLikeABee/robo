# Stick notes

Stick notes lets a signed-in person create a titled note, find it again after a reload, search the list, and discard a draft.

## Sub-features

- `stick-open` shows the stick-note list.
- `stick-save` stores a title and shows it on a card.
- `stick-reload` shows that same card after a fresh load.
- `stick-search` filters the cards by title.
- `stick-search-empty` shows the empty search state.
- `stick-cancel` drops an unsaved draft.

## How to get to it (user POV)

- Open `/dorphdata/case-tasks`.
- On a DorphNotes page wide enough to show the side nav, choose `Stick notes`.
- On a narrow viewport, choose `Open navigation`, then `Stick notes`.
- From chat, choose header `DorphNotes`. That opens an iframe of `/dorphdata`, which then needs `Stick notes` inside the frame.

## Driving it with verify-dorph

Preconditions:

- `verify-dorph.sh doctor` prints `verify-dorph: ok`.
- The browser is signed in on `http://127.0.0.1:13031`.
- No card is titled `Release checklist` or `Discard me`.

- **Open the list.** Go to `http://127.0.0.1:13031/dorphdata/case-tasks`. A heading `Stick notes` and a button `New stick note` are visible. The textbox named `Search stick notes` is visible.
- **Open the editor.** Click `New stick note`. A heading `New stick note` is visible. The `Title` field is not on this first tab.
- **Enter a title.** Click the tab named `Details`. Fill the textbox named `Title` with `Release checklist`. Leave the prefilled `Start date/time` and `End date/time` values as they are.
- **Save.** Click the button named `Save`. The heading `New stick note` is gone and a card shows `Release checklist`.
- **Confirm persistence.** Go to `http://127.0.0.1:13031/dorphdata/case-tasks` again. The card `Release checklist` is still there.
- **Search hit.** Fill `Search stick notes` with `Release checklist`. The card remains visible.
- **Search miss.** Fill `Search stick notes` with `volcano`. The text `No stick notes match.` is visible and `Release checklist` is not.
- **Clear the filter.** Fill `Search stick notes` with an empty value. The `Release checklist` card is visible again.
- **Cancel a draft.** Click `New stick note`, click the tab `Details`, fill `Title` with `Discard me`, and click `Cancel`. The list has no `Discard me` card. `Release checklist` remains.
- **Proof.** With the filter cleared and `Release checklist` on screen, save a snapshot and a screenshot to `artifacts/stick-notes/list.aria.txt` and `artifacts/stick-notes/list.png`. Both show the heading `Stick notes` and the title `Release checklist`, and neither shows `Discard me`.

The header iframe entry is not driven by the steps above. Open it only as its own check: from `/`, click `DorphNotes`, confirm the heading `DorphNotes`, and record that the harness cannot see the list inside the frame. Do not mark `stick-save` passed because of that panel.

## Gotchas

- `/dorphdata` redirects to Contents & Data, not stick notes. Use `/dorphdata/case-tasks` or the `Stick notes` nav button.
- The drawer opens on the `HTML` tab. `Title` is on `Details`. `Save` with an empty title shows `Title is required.` and does not create a card.
- Create does not show a Description field. A new card's body reads `No description`. That is the create form, not a failed save. The card is a button whose accessible name is the title plus `No description`, for example `Release checklist No description`.
- `Start date/time` and `End date/time` are already set to the local day. Clearing either one makes `Save` fail.
- `Generate` calls the model provider. Do not click it for this journey.
- The nav button `Stick notes` is hidden below the `md` breakpoint (900px). Use `Open navigation` first.
- Search is the loaded list, not a separate page. `No stick notes match.` appears only when the query is non-empty and nothing matches.
