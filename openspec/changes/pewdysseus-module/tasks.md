# Tasks

## 1. Pinned Pewdysseus tree

- [x] 1.1 Add `pewdysseus/` as a pinned submodule (or pinned clone) of `https://github.com/odysseus-dev/odysseus` at a recorded `dev` commit, with upstream `LICENSE` present. Verify `git -C pewdysseus rev-parse HEAD` prints that commit and `pewdysseus/LICENSE` names AGPL-3.0.
- [x] 1.2 Keep Pewdysseus out of the Dorph CRA bundle and the Go server. Verify `dorph/frontend` package sources do not import `pewdysseus/`, and a search of `dorph/*.go` does not embed that tree.

## 2. Name, theme, frame, and login

- [x] 2.1 Replace user-visible Odysseus wordmarks and titles with Pewdysseus. Leave Python module paths and route ids unchanged. Verify the loaded UI title and wordmark read Pewdysseus and do not show the Odysseus wordmark.
- [x] 2.2 Point Pewdysseus chrome tokens at Graphite Aurora (charcoal surfaces, teal `#65D6C4`, ice-blue secondary). Verify the main chrome background and primary accent match those values and are not the upstream palette.
- [x] 2.3 Allow the Dorph origin to frame Pewdysseus, and set module env `AUTH_ENABLED=true` and `LOCALHOST_BYPASS=false`. Verify a response from the Pewdysseus UI allows framing from the Dorph app origin, and the env file used by the module contains both settings.
- [x] 2.4 Document the pin commit, the AGPL boundary, and the start command beside the module (short note in the existing operator docs, not a new product). Verify the note names the commit, AGPL-3.0-or-later, and the command an operator runs.

## 3. Dorph AI modal

- [x] 3.1 Add `PewdysseusModal` using `app-shell-modal app-shell-modal--full`, a dark loading state, and an error that names the start command. The frame URL comes from `REACT_APP_PEWDYSSEUS_URL` or `http://127.0.0.1:7011` and MUST NOT append `userspanel_token`. Verify a frontend test reads the component source (same style as `appShellModal.test.js`) and asserts the shell classes, the default port, and the absence of `userspanel_token`.
- [x] 3.2 Add a header control and English plus Chinese strings in `messages.js`. Wire open and close in `SkoolAiChat.js` so closing returns to the same chat. Verify the header test or a source test expects the Pewdysseus label and that DorphNotes and DorphTools open paths are still present.
- [x] 3.3 Extend `appShellModal.test.js` so Pewdysseus is included in the 96vw / 96dvh rule and is not capped at 1200px. Verify that test passes.

## 4. Optional launcher

- [x] 4.1 Add `pewdysseus` to the default `start-all.sh` stack on port 7011, and sync Dorph's current AI provider into it before launch. Verify `ALL_SERVICES` includes `pewdysseus` and `scripts/pewdysseus_provider.py --check` passes.
- [x] 4.2 Run `openspec validate pewdysseus-module --strict` and the frontend tests from tasks 3.1–3.3. Verify both exit 0.

## Workflow follow-up

- Archive the change after implementation review.
- Do not sync these deltas until the module behaves as the specs say.
