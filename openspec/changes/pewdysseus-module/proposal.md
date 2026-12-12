# Proposal

## Why

Operators need the full [Odysseus](https://github.com/odysseus-dev/odysseus) workspace (chat, agents, research, documents, email, notes, calendar, and the rest of that product) inside Dorph AI, under our name and our look, without turning Dorph chat, DorphNotes, or DorphTools into Odysseus. Odysseus is a separate self-hosted app (Python, default branch `dev`, AGPL-3.0-or-later, about three thousand files). Folding that tree into the Dorph Go app would mix licenses, duplicate the chat stack, and hand Odysseus shell and mail tools the Dorph session.

## What Changes

- Add **Pewdysseus** as one Dorph AI module. The header opens it in a large modal, the same idea as DorphNotes and DorphTools. Closing the modal returns to the same chat.
- The modal hosts the whole Odysseus product, not a trimmed feature list. User-visible names, titles, and wordmarks say Pewdysseus. Odysseus branding and its default palette are replaced with Dorph Graphite Aurora (charcoal, teal, ice-blue). The eight other Dorph appearance themes are not required in this change.
- Pewdysseus stays its own process and its own login. It is not compiled into the Dorph server, and the modal does not pass `userspanel_token` or the Dorph session cookie into it. Dorph chat, DorphNotes, and DorphTools stay the product they are today.
- Ship Pewdysseus as a clearly bounded AGPL-3.0-or-later work (upstream `LICENSE`, notices, and source offer kept). Do not copy Odysseus into proprietary Dorph packages as if the license did not travel with the code.
- REA is not part of this change. Odysseus publishes complete source; REA is for shipped binaries and packaged apps, and the REA connection in this session is down.

## Capabilities

### New Capabilities

- `pewdysseus-shell-modal`: Dorph AI opens and closes Pewdysseus in a large in-app modal, including a dark loading and failure state when the Pewdysseus UI is not up.
- `pewdysseus-workspace`: Pewdysseus is the full Odysseus workspace under the Pewdysseus name and Graphite Aurora theme, with its own auth and an AGPL source boundary. It does not replace Dorph chat, notes, or tools.

### Modified Capabilities

- None. Header rules that keep DorphUtils off the header, and the phone-shell rule that header actions must not scroll sideways, already cover a new control. `large-shell-modals` is still only an in-flight change, not a spec under `openspec/specs/`.

## Impact

- Dorph AI header, locale strings (English and Chinese), a new modal component beside `DorphNotesModal` and `AiToolsWorkspaceDrawer`, and the existing 96vw shell-modal styles.
- A sibling Pewdysseus runtime (upstream Odysseus, themed and renamed), started on its own port. `start-all.sh` may grow an optional target. Default Dorph start must still come up if Pewdysseus is not running; the modal shows the failure state instead.
- License and distribution: AGPL-3.0-or-later stays on the Pewdysseus tree. No new database in Dorph. No Files workspace. No Dorph JWT bridge in this change.
