# Proposal

## Why

Saturated purple on dusk glass now reads as fatigue, not craft. Operator chrome needs the Obsidian & Aurora palette (charcoal surfaces, mint primary, ice-blue secondary) so Dorph AI feels like a calm research workstation instead of a neon-violet dashboard.

## What Changes

- **BREAKING (visual):** Replace twilight purple/fuchsia tokens (`#221c34`, `#8b5cf6`, `#e879f9` and siblings) with Obsidian & Aurora: page `#11151B`, surface `#191F28`, elevated `#242D38`, border `#34404D`, text `#E5EDF5` / `#91A0B1`, accent `#65D6C4`, secondary `#83B9FF`, success `#55C99A`, warning `#E7B86A`, error `#EF777F`. Keep `data-chat-theme='twilight'` as the attribute; change the values.
- Centralize those colors on existing CSS variables and MUI `theme.js`. Do not add a new design-system package or webfont. Solid mint for primary actions — no purple gradients, no 2px glow borders, no extra glass layers.
- Restyle the existing Dorph AI shell in place: header, session rail, transcript (user/assistant, markdown, code, tables), composer, and the Notes & TODOs / Context & Knowledge pane. Preserve every control and flow.
- Retint DorphNotes bento rails and Stick notes, plus Content Maker dark, Event Logs operator, Project, and AI tools tokens, so sibling chrome does not stay violet after chat moves.
- Point generated-document overlay accents at `#65D6C4 #83B9FF #55C99A`. Grill write stays colour-free markdown.
- Public Event Logs forms, the DorphUtils tree, and pixel-art fixtures stay as they are. No Files workspace. No light/dark switch. No new npm UI libraries.

## Capabilities

### New Capabilities

- `obsidian-aurora-chrome`: Operator chrome (Dorph AI shell, DorphNotes lists, sibling dark apps) uses the Obsidian & Aurora token set, restrained accents, and 1px borders instead of saturated purple glass.

### Modified Capabilities

- `html-anything-base-skill`: Compact overlay hexes must be the Aurora set, not purple/fuchsia.
- `dorph-generated-document-theme`: Generated HTML page, text, and multi-accent hexes must match Obsidian & Aurora.

## Impact

- Dorph AI: `App.css` twilight tokens, `theme.js`, session/assistant/composer classes, knowledge pane.
- DorphNotes: `BentoMasterRail` selected edge, Stick notes palettes, drawer chrome that hard-codes violet.
- Content Maker dark, Event Logs operator, AI tools, Project token files.
- `pkg/dorphai` compact overlay, PromptHelper, htmldoc, preview CSS, Project generated HTML.
- Tests that pin `#8b5cf6` / `#e879f9` / `#221c34` as product chrome.
- No API, auth, or layout-tree changes. No new dependencies.
