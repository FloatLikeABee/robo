# Design

## Context

See proposal.md. Specs: `pewdysseus-shell-modal`, `pewdysseus-workspace`.

Dorph AI already opens large modules with `app-shell-modal` / `app-shell-modal--full` (about 96vw by 96dvh, full-height variant 100dvh). DorphNotes loads same-origin `/dorphdata`. DorphTools loads another origin (`REACT_APP_BK_URL`) and appends `userspanel_token`. Odysseus is a third shape: its own Python server, default UI port 7011, Docker image `ghcr.io/odysseus-dev/odysseus`, AGPL-3.0-or-later, `dev` is the upstream default branch. Nothing in this repo listens on 7011. Graphite Aurora tokens already live on the chat shell (`--chat-accent: #65D6C4` and the charcoal surfaces in `dorph/frontend/src/App.css`).

ECC planning shape used here: one host for the modal, one process for the workspace, alternatives written down, no second chat stack. Compound Engineering pressure test is in Decisions. REA was not used: the skill skips published source repositories, and the REA server is not connected.

## Goals / Non-Goals

**Goals:**

- One header control, one modal, one Pewdysseus process that still is Odysseus feature-for-feature.
- Theme and name change only at the branding layer.
- License and auth boundaries that survive a later audit.

**Non-Goals:**

- Replacing Dorph chat, DorphNotes, DorphTools, or provider settings.
- Single sign-on, Dorph JWT, or passing `userspanel_token`.
- Following all eight Dorph appearance themes.
- Restyling documents Pewdysseus generates.
- REA decompilation, a Files tab, or a new Dorph database.
- Publishing Pewdysseus as the Dorph server binary.

## Decisions

### 1. Sibling process, not a port into Go or the CRA bundle

Pewdysseus runs as upstream Odysseus (compose or the upstream native start) and is iframed. The Dorph server does not import it.

Alternatives:

- Copy the three-thousand-file tree into `dorph/` and retheme in place. Rejected: AGPL code inside the proprietary app, and two agent/chat runtimes in one binary.
- Reimplement the feature list in React. Rejected: that is a new product, not "all of it".
- Deep-link out to a new tab. Rejected: the operator asked for a modal like DorphNotes and DorphTools.

### 2. Pin upstream, patch branding only

Vendor as a git submodule (or a pinned clone) at `pewdysseus/`, recording the upstream commit. User-visible strings and the wordmark become Pewdysseus. Python package names, routes, and tool ids stay upstream so a later upstream diff still applies. Theme work overrides Odysseus color tokens to Graphite Aurora (`#65D6C4` teal, ice-blue secondary, charcoal surfaces). Do not inject Dorph CSS across origins.

Alternatives:

- Rename every identifier. Rejected: breaks upstream sync for no operator-visible gain.
- Restyle by wrapping the iframe in a CSS filter. Rejected: it will not match Graphite Aurora and it harms text.

### 3. Modal copies the tools shell, not the tools token

New `PewdysseusModal` follows `AiToolsWorkspaceDrawer`: overlay, `app-shell-modal app-shell-modal--full`, dark loading, error state that tells the operator how to start the process. `src` is `REACT_APP_PEWDYSSEUS_URL` or `http://127.0.0.1:7011`, with locale query if the frame helper already supports it, and without `userspanel_token`. Header control sits with DorphNotes and DorphTools. English and Chinese strings live in `messages.js`.

The upstream app must allow being framed by the Dorph origin (`frame-ancestors` / `X-Frame-Options`). Without that, the modal can only show the failure state.

`LOCALHOST_BYPASS` stays false for this module so a Dorph session never skips Pewdysseus login, including on a developer machine. `AUTH_ENABLED` stays true.

### 4. Optional start, required failure UI

`start-all.sh` starts `pewdysseus` with the default stack on port 7011. Before the process starts, `scripts/pewdysseus_provider.py` copies the saved Dorph chat provider, or `DORPH_AI_*` when none is saved, into the Pewdysseus endpoint named Dorph. If that process is down, the modal shows the error.

### 5. AGPL boundary

`pewdysseus/` keeps `LICENSE` and notices. The CRA build must not import that frontend. Document the source offer next to the submodule pointer. This design is not a license opinion; it is the boundary that keeps the obligation on the modified Odysseus program instead of smearing it through Dorph.

## Risks / Trade-offs

- [Upstream frame policy blocks the iframe] → Set frame ancestors for the Dorph origin before calling the modal done. If upstream refuses, stop and report; do not proxy the HTML through the Dorph server (that would pull AGPL into the Go process).
- [Shell, mail, and MCP tools inside Pewdysseus] → Own login, auth on, no Dorph token, do not expose 7011 publicly. Dorph chat tools are unchanged.
- [Submodule drift] → Pin a commit. Upgrades are a later change, not a floating `dev` branch in the default start.
- [Header overflow on a phone] → Reuse the existing header action pattern so the new control wraps instead of widening the document. The phone-shell spec already requires that.
- [Feature overlap confuses operators] → Subtitle in the modal says this is the Pewdysseus workspace, not DorphNotes or DorphTools. Do not hide Dorph entries.
- [Docker is heavy] → Optional target. Document the upstream command in the modal error.

## Migration Plan

1. Add the pinned `pewdysseus/` tree and branding patch. No Dorph data migration.
2. Add the modal and header control. Ship with the UI still stoppable.
3. Rollback: remove the header control and stop the Pewdysseus process. Dorph data is untouched.

## Open Questions

None that change the specs or the task order. The upstream commit SHA is recorded when the pin is created.
