# Chat

Chat is the signed-in home of Dorph AI. The composer accepts a draft, and the header opens DorphNotes over the page.

## Sub-features

- `chat-composer` shows the message field and a disabled send control when the field is empty.
- `chat-draft` keeps typed text in the field and enables send.
- `chat-notes-entry` opens the DorphNotes panel from the header.
- `chat-send` submits the draft to the configured model. This is not an isolated check.

## How to get to it (user POV)

- Sign in. The app lands on `/`.
- Open `http://127.0.0.1:13031/` while the verification session cookie is present.

## Driving it with verify-dorph

Preconditions:

- `verify-dorph.sh doctor` prints `verify-dorph: ok`.
- The browser is signed in on `http://127.0.0.1:13031`.

- **Empty composer.** Open `http://127.0.0.1:13031/`. A textbox with placeholder `Type a message or upload image/PDF…` is visible. The send button named `➤` is disabled. Do not press it.
- **Draft.** Fill that textbox with `Verification draft`. The field shows that text and `➤` becomes enabled. Do not click `➤`.
- **Clear the draft.** Click the button named `Clear text`. The field is empty and `➤` is disabled again.
- **Open DorphNotes.** Click the button named `DorphNotes`. A heading `DorphNotes` is visible and a button named `Close DorphNotes` is visible. The notes UI inside the iframe is not visible to this harness.
- **Close DorphNotes.** Click `Close DorphNotes`. The heading `DorphNotes` is gone and the composer is visible again.
- **Proof.** Save a snapshot and a screenshot of the cleared composer to `artifacts/chat/composer.aria.txt` and `artifacts/chat/composer.png`. Both show the placeholder and no `Verification draft`.
- **Send.** Do not run this sub-feature on the isolated instance. It calls the model provider named by `DORPH_AI_*` in the repo-root `.env`. Report `chat-send` as not driven, with that reason.

## Gotchas

- The composer textbox's accessible name is the placeholder `Type a message or upload image/PDF…`. There is no separate aria-label.
- The send control's accessible name is `➤`. Clicking it starts a live model request.
- `Clear text` exists only while the field is non-empty.
- Header `DorphNotes` loads `/dorphdata` in an iframe. Seeing the panel title does not prove stick notes, timelines, or stories. Drive those on their own routes.
- `More apps` (button name `More apps`) repeats `DorphNotes` in a menu. That is the same panel, not a second product.
