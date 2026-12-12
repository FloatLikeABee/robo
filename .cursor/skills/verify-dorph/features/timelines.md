# Timelines

Timelines lets a signed-in person save a titled timeline from typed events, or ask the model to build one from a file, URL, or paste.

## Sub-features

- `timelines-open` shows the timeline list and the new-timeline dialog.
- `timelines-save` stores a title and one event without calling the model.
- `timelines-reload` shows that timeline after a fresh load.
- `timelines-cancel` closes an unsaved dialog.
- `timelines-generate` sends a source to the model. This is not an isolated check.

## How to get to it (user POV)

- Open `/dorphdata/timelines`.
- On a DorphNotes page, choose `Timelines` in the side nav, or `Open navigation` then `Timelines` on a narrow viewport.
- From chat, choose header `DorphNotes`, then `Timelines` inside the iframe.

## Driving it with verify-dorph

Preconditions:

- `verify-dorph.sh doctor` prints `verify-dorph: ok`.
- The browser is signed in on `http://127.0.0.1:13031`.
- No timeline is titled `Release timeline`.

- **Open the list.** Go to `http://127.0.0.1:13031/dorphdata/timelines`. A heading `Timelines` is visible. The empty list reads `No timelines yet.` A button named `New` is in that page header.
- **Open the dialog.** Click `New`. A dialog heading `New timeline` is visible, with a textbox named `Title (optional)`, a textbox named `Time 1`, a textbox named `Detail`, and buttons `Cancel`, `Save events`, and `Generate`.
- **Save events.** Fill `Title (optional)` with `Release timeline` and `Detail` with `Ship the build`. Click `Save events`. An alert reads `Timeline saved.` A button whose name starts with `Release timeline` is in the list.
- **Confirm persistence.** Go to `http://127.0.0.1:13031/dorphdata/timelines` again. The button whose name starts with `Release timeline` is still there.
- **Cancel a draft.** Click `New`, fill `Title (optional)` with `Discard timeline`, and click `Cancel`. The dialog is gone and no button name starts with `Discard timeline`.
- **Proof.** Save a snapshot and a screenshot of the reloaded list to `artifacts/timelines/list.aria.txt` and `artifacts/timelines/list.png`. Both show the heading `Timelines` and `Release timeline`.
- **Generate.** Do not click `Generate` on the isolated instance. It calls the model provider. Report `timelines-generate` as not driven, with that reason. A `Save events` pass does not cover it.
- **Iframe entry.** From `/`, click `DorphNotes` and record that the harness cannot click `Timelines` inside the frame. Do not mark the list verified from that panel.

## Gotchas

- The page-level `New` button is also used on Stories and Research. Drive it only while the heading is `Timelines` and the path is `/dorphdata/timelines`.
- `Save events` requires a title and at least one non-empty `Detail`. Otherwise the dialog shows `Enter a title and at least one detail.` and nothing is stored.
- `Generate` requires a file, URL, or paste. It is a different request from `Save events`.
- The list button's accessible name includes the title and a timestamp. Match the title as a prefix, not as the entire name.
- Prior stories are not imported. An empty verification database shows `No timelines yet.`
