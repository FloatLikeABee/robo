# OpenSpec project notes

## Dorph AI Files workspace

Do not restore Dorph AI’s IndexedDB Files tab (local folder picker, recents, pins, `AgentFilesTab`, `filesWorkspaceStore`, database `dorphai-files-workspace`) unless the product owner explicitly says yes.

Current Files policy is `dorphai-drop-files-workspace` while that change is active, or `openspec/specs/dorphai-no-files-workspace/spec.md` after that change is archived and its delta is synced. The agent shell has Notes & TODOs and Context & Knowledge only, and a stored `files` tab means Context & Knowledge.

These archived changes are history, not work to re-implement, and their delta specs must not be merged into `openspec/specs/`:

- `2026-09-24-dorphai-files-session-workspace`
- `2026-09-24-dorphai-restore-folder-workspace-session`
- `2026-09-24-dorphai-files-folder-survives-refresh`
- `2026-09-24-dorphai-remember-files-workspace-open`
- `2026-09-24-dorphai-pinned-files-readable-context`

Active changes that still mention a Files tab are not permission to bring it back: `dorphai-agent-workspace`, `dorphai-restore-missing-webpack-modules`, and `platform-trim-readme-chat-skills`. Their proposals mark that part superseded.

## Dorph AI appearance themes

Dorph AI chrome is a multi-theme app. Graphite Aurora (`data-chat-theme='twilight'`) is the default: charcoal surfaces, teal primary, ice-blue secondary. Operators pick among eight complete palettes (including Arctic Silver, the light scheme) from Appearance & Themes. Legacy `dark` migrates to `twilight`; legacy `light` migrates to `arctic-silver`. Generated HTML documents, grill write, public Event Logs forms, and pixel-art fixtures stay Graphite Aurora / colour-free and do not follow the operator theme.
