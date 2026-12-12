# Stories

Stories lets a signed-in person describe a note or a questionnaire and have the model write it. The isolated instance can open and close that dialog. Generating the story calls the model.

## Sub-features

- `stories-open` shows the story list and the new-story dialog.
- `stories-cancel` closes the dialog without creating a story.
- `stories-generate` writes a story from the idea. This is not an isolated check.

## How to get to it (user POV)

- Open `/dorphdata/big-notes`.
- On a DorphNotes page, choose `Stories` in the side nav, or `Open navigation` then `Stories` on a narrow viewport.
- From chat, choose header `DorphNotes`, then `Stories` inside the iframe.

## Driving it with verify-dorph

Preconditions:

- `verify-dorph.sh doctor` prints `verify-dorph: ok`.
- The browser is signed in on `http://127.0.0.1:13031`.

- **Open the list.** Go to `http://127.0.0.1:13031/dorphdata/big-notes`. A heading `Stories` is visible, with a button named `New` in that page header.
- **Open the dialog.** Click `New`. A dialog heading `New story` is visible, with a textbox named `Your idea`, a `Type` choice, `Dark` and `Light` theme choices, and buttons `Cancel` and `Generate`. `Generate` is disabled while `Your idea` is empty.
- **Cancel.** Fill `Your idea` with `Discard story`. `Generate` becomes enabled. Click `Cancel`. The dialog is gone and the list does not show a story titled `Discard story`.
- **Proof.** Save a snapshot and a screenshot of the list after cancel to `artifacts/stories/list.aria.txt` and `artifacts/stories/list.png`. Both show the heading `Stories` and neither shows `Discard story`.
- **Generate.** Do not click `Generate` on the isolated instance. It calls the model provider and can take about a minute. Report `stories-generate` as not driven, with that reason. Cancelling the dialog does not cover it.
- **Iframe entry.** From `/`, click `DorphNotes` and record that the harness cannot click `Stories` inside the frame.

## Gotchas

- The route is `/dorphdata/big-notes`. The visible heading is `Stories`. A platform label of `Big notes` is rewritten to `Stories` on this page.
- The page-level `New` button is also used on Timelines and Research. Drive it only while the heading is `Stories` and the path is `/dorphdata/big-notes`.
- There is no local save on this dialog. The only create action is `Generate`.
- `Generate` stays disabled until `Your idea` has non-whitespace text.
