# Proposal

## Why

Graphite Aurora is now the only live look, even though leftover `dark` / `light` CSS and a `skool-ai-chat-theme` key already exist. Operators cannot choose another visual identity, and a naive eight-copy CSS fork would drift. The product needs one token registry, eight complete palettes, and a gallery that switches paint without a reload.

## What Changes

- **BREAKING (visual, opt-in):** Operators can leave Graphite Aurora. Arctic Silver is a light scheme and overrides the previous dark-only chrome rule for the Dorph CRA app. Generated documents, grill write, public Event Logs forms, and pixel-art fixtures stay as they are.
- Keep Graphite Aurora as Theme 01 and the default. Persist the existing `twilight` id so current sessions do not jump.
- Add seven more complete palettes: Midnight Ocean, Emerald Forest, Arctic Silver, Rose Quartz, Cyber Pulse, Desert Dusk, Lavender Nebula. Each fills the same semantic token set (surfaces, text, accents, chat bubbles, controls, status, overlay). Changing only the primary button is not a theme.
- Centralize themes as structured objects. Apply CSS custom properties on `[data-chat-theme]` so the live shell and gallery previews share one source. Component CSS uses those variables, not theme-id selectors or leftover purple literals.
- Switch at runtime: set tokens, MUI palette, and canvas accents immediately, keep chat/session/knowledge state, persist the id with the existing localStorage key, restore on the next visit, fall back to Graphite Aurora if the saved id is unknown. Legacy `dark` still migrates to `twilight`. Legacy `light` maps to Arctic Silver.
- Add an Appearance & Themes gallery (Dark / Light groups, mini-shell preview cards, name, tagline, active state, keyboard) on User settings and as a dialog from the chat session-bar settings cluster.
- Audit Dorph AI + in-app DorphNotes chrome so header, sidebar, transcript, composer, notes, knowledge, skills, tools, forms, dialogs, and admin lists follow the active theme. Do not retint sibling product iframes or html-anything overlays in this change.

## Capabilities

### New Capabilities

- `dorph-appearance-themes`: Operator-selectable visual themes for the Dorph CRA app — registry of complete semantic palettes, runtime apply without reload, persistence, and an Appearance gallery.

### Modified Capabilities

- `dorph-generated-document-theme`: Chat markdown follows the active operator theme (including Arctic Silver). Generated HTML documents and html-anything overlays stay Graphite Aurora dark regardless of that choice.

## Impact

- Dorph AI: `chatTheme.js`, `App.css` twilight selectors, `theme.js`, `App.js` / `AdminLayout.js` MUI providers, agent shell, workspace panes, in-app modals, User settings.
- Canvas and JS literals that pin mint/ice (`activityOrb`, `knowledgeGraph`, session swatches, selected bento edges).
- Tests that assume a single twilight palette or that `light` migrates to `twilight`.
- `openspec/project.md` dark-only / single-preset note.
- No API, auth, chat-history, or knowledge-graph data changes. No new npm UI libraries. No Files workspace.
