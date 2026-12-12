# Proposal

## Why

Dorph has agent notes, tasks, and DorphNotes, and it does not have a file-based GitHub-Flavored Markdown notebook. The current Notable app at notable.app cannot be copied in: newer versions are closed source. The last open release, v1.5.1, is AGPL-3.0 and is the notebook to adapt, recolored to Graphite Aurora.

## What Changes

- Add **Notable** as a Dorph AI header module. It opens in a large modal, the same shell idea as DorphNotes, and closing it returns to the same chat. The user-facing name stays Notable.
- Pin upstream tag `v1.5.1` (commit on that tag). Do not track `master`. `master` has no application source. Do not ship the current proprietary Notable download.
- Recolor the pinned notebook to Dorph Graphite Aurora (charcoal `#11151B`, teal `#65D6C4`, ice-blue `#83B9FF`). Dark only. The other Dorph appearance themes are out of scope.
- Keep notes as markdown files under `./data/notable`. Do not write them into Dorph note rows, and do not pass `userspanel_token` into the notebook.
- Keep the AGPL-3.0 text, notices, and source offer on the Notable tree. Do not compile Notable into the Dorph Go server.
- Leave Dorph chat, DorphNotes, agent notes, and the note pool as they are.

## Capabilities

### New Capabilities

- `notable-shell-modal`: Dorph AI opens and closes the Notable notebook in a large modal, with a dark loading and failure state when the notebook UI is not up.
- `notable-workspace`: The notebook is pinned v1.5.1, Graphite Aurora, file-backed, and AGPL-bounded. It does not replace Dorph notes.

### Modified Capabilities

- None.

## Impact

- A sibling Notable tree pinned to v1.5.1, served on loopback and framed by Dorph. `start-all.sh` gains a Notable target. If that process is down, the rest of `start-all.sh` still comes up and the modal shows the failure state.
- New notes directory `./data/notable`. No new database. No Dorph JWT bridge. No Files tab.
- License: AGPL-3.0 stays on the Notable tree. v1.3.0 (MIT) is the older, smaller alternative and is not the pin.
