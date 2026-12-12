# Design

## Context

See proposal.md for motivation. Graphite Aurora already lives on `html[data-chat-theme='twilight']` plus MUI `theme.js`. `App.css` still prefixes ~40 component rules with that twilight selector, leftover `dark` / `light` palettes are incomplete, `App.js` only accepts `dark|light|twilight` on `dorph-chat-theme`, and `AdminLayout.js` hard-codes `themeMode = 'dark'`. Persistence is `localStorage['skool-ai-chat-theme']`. Canvas (`activityOrb`, `knowledgeGraph`) and session swatches pin mint/ice literals. Generated HTML and grill stay Graphite Aurora / colour-free per `dorph-generated-document-theme`.

## Goals / Non-Goals

**Goals:**

- One JS theme registry as the only palette source. CSS variables on `[data-chat-theme='<id>']` so the live shell and gallery cards share values.
- Eight complete palettes. Component CSS reads `var(--chat-*)` with no per-theme selector forks.
- MUI, canvas, and swatches consume the same registry as CSS.
- Apply before first paint when a saved id exists.

**Non-Goals:**

- Theme editor, user-authored themes, OLED / Solarized / etc. (registry is the extension point).
- Theming Event Logs / Content Maker / Project / AI tools / DorphUtils iframes.
- New fonts, new npm UI libraries, `@layer` rewrite, or a second token naming scheme (`--color-bg-application`).
- Retinting generated documents, grill markdown, public forms, or pixel-art fixtures.

## Decisions

### JS registry is the source of truth

`dorph/frontend/src/lib/themes/registry.js` exports `THEMES`, `DEFAULT_THEME_ID = 'twilight'`, `THEME_TOKEN_KEYS`, `resolveThemeId`, `themeCssText`, and `applyTheme`. Each theme is `{ id, name, tagline, scheme: 'dark'|'light', group, mood, tokens }`. At module load, inject one `<style id="dorph-theme-tokens">` with `[data-chat-theme='<id>'] { --chat-*: ... }` for every theme. `applyTheme(id)` sets `document.documentElement` `data-chat-theme`, `color-scheme`, persists the resolved id, and dispatches `dorph-chat-theme`. Gallery cards set `data-chat-theme` on a subtree and inherit the same variables.

**Alternative considered:** Eight hand-written CSS blocks plus a JS metadata file. Rejected — MUI and canvas would drift from CSS.

**Alternative considered:** Inline `element.style.setProperty` only on `html`. Rejected — gallery previews could not isolate a theme without painting the whole app.

### Keep persisted id `twilight` for Graphite Aurora

Display name is Graphite Aurora. Saved id stays `twilight` so existing sessions and tests do not jump. Accept alias `graphite-aurora` → `twilight`. Legacy `dark` / empty / unknown → `twilight`. Legacy `light` → `arctic-silver` (the only light theme), not twilight.

Ids: `twilight`, `midnight-ocean`, `emerald-forest`, `arctic-silver`, `rose-quartz`, `cyber-pulse`, `desert-dusk`, `lavender-nebula`.

### Extend `--chat-*`, do not invent a second layer

Map the spec's semantic list onto the existing custom properties. Add only the missing names. Keys in `tokens` match these CSS names:

| Semantic | CSS variable |
| --- | --- |
| Application / workspace / sidebar / nav | `--chat-page-bg`, `--chat-panel`, `--chat-sidebar`, `--chat-nav-bg` |
| Elevated / cards | `--chat-surface`, `--chat-surface2`, `--chat-card` |
| Text | `--chat-text`, `--chat-text-secondary`, `--chat-text-muted` |
| Accents | `--chat-accent`, `--chat-accent-soft`, `--chat-highlight`, `--chat-on-accent` |
| Borders / hover / active / focus | `--chat-border`, `--chat-divider`, `--chat-hover`, `--chat-active`, `--chat-focus` |
| Buttons / inputs | `--chat-btn-primary-bg`, `--chat-btn-primary-fg`, `--chat-btn-secondary-bg`, `--chat-btn-secondary-fg`, `--chat-input-bg` |
| Chat / code | `--chat-user-bubble`, `--chat-msg-bg`, `--chat-code-bg` |
| Status | `--chat-success`, `--chat-warning`, `--chat-error`, `--chat-info` |
| Chrome | `--chat-scrollbar-thumb`, `--chat-scrollbar-track`, `--chat-overlay`, `--chat-tooltip-bg`, `--chat-tooltip-fg` |

Existing `--chat-card-warm`, `--chat-glass-*` keep working by aliasing to surface/border in the generated CSS. `THEME_TOKEN_KEYS` is the contract a new theme must fill; a unit test asserts every theme has every key.

**Alternative considered:** Primitive / semantic / component three-tier tokens. Extra files, same paint.

### Unscope component CSS

Delete `html[data-chat-theme='twilight']` prefixes on component rules in `App.css` so one tree serves all themes. Delete the leftover incomplete `dark` / `light` palettes and `html[data-chat-theme='light']` overrides. Hardcoded `#65D6C4` / `#11151B` in component CSS become `var(--chat-accent)` / `var(--chat-page-bg)`. JS literals in `theme.js`, `activityOrb.js`, `knowledgeGraph.js`, `sessionSwatch.js`, bento selected edge, and AdminDataGrid mint fills read `tokens` (or CSS variables via `getComputedStyle` where a canvas tick already runs).

**Alternative considered:** Copy the twilight selector block eight times. That is the failure mode this change exists to avoid.

### MUI and both shells subscribe to the same id

`getAdminTheme(themeId)` builds the MUI palette from `THEMES[id].tokens` and `scheme`. `App.js` drops the `dark|light|twilight` allowlist and stores the resolved id. `AdminLayout.js` stops forcing `themeMode = 'dark'` and listens to `dorph-chat-theme` the same way, so User settings and DorphNotes lists follow the gallery.

`color-scheme` on `html` follows `scheme` so native scrollbars and form controls match Arctic Silver.

### Boot script before paint

A tiny inline script in `dorph/frontend/public/index.html` reads the storage key, maps legacy values, sets `data-chat-theme` and `color-scheme` on `<html>` before CSS. Unknown ids stay as the attribute until JS runs `resolveThemeId` and corrects storage. `:root` in CSS still carries Graphite Aurora variables as a fallback if the attribute is missing.

### Gallery is one component, two doors

`AppearanceGallery` is a radiogroup: Dark / Light headings, one card per theme, name, tagline, mood tags, four swatches, and a CSS-only mini-shell (nav strip, user bubble, assistant bubble, panel, button) scoped with `data-chat-theme`. Active card uses `aria-checked` plus a 1px `--chat-focus` edge. Keyboard: arrow keys move, Space/Enter apply.

Mount it (1) as a section on User settings and (2) in a dialog opened from the session-bar settings cluster, next to provider settings — operators can watch chat repaint. One component, no second palette.

Transitions: 160ms on `background-color`, `color`, `border-color` only. `prefers-reduced-motion: reduce` disables them. No glow, mesh, blur stack, or Quantix-style galaxy chrome.

### Personality is palette, not layout

Shared type, spacing, radii, and interaction. Each theme's personality is the surface stack plus accent pair (warm brown vs navy vs plum), not a different shell. User bubbles stay elevated + 1px secondary-accent leading edge; assistant stays surface + 1px border; primary actions stay solid accent with `--chat-on-accent` ink. `--chat-atmosphere` is unused for now.

Frontend-philosophy's call for new display fonts is rejected: system-ui stays, overlay HTML stays Arial.

### Palettes

Graphite Aurora keeps the live aurora hexes. The other seven follow the sample cards (four-swatch identity plus readable text/status). Accent fills never rely on light ink on a light accent.

| Id | Scheme | Page / surface / elevated | Text / muted | Accent / highlight / on-accent |
| --- | --- | --- | --- | --- |
| `twilight` | dark | `#11151B` / `#191F28` / `#242D38` | `#E5EDF5` / `#91A0B1` | `#65D6C4` / `#83B9FF` / `#11151B` |
| `midnight-ocean` | dark | `#0B1220` / `#15203A` / `#1C2B4A` | `#E8F1FF` / `#7E8FB0` | `#3B82F6` / `#22D3EE` / `#0B1220` |
| `emerald-forest` | dark | `#0E1512` / `#18221C` / `#22302A` | `#E6F3EC` / `#8FA89A` | `#3DDC97` / `#C5D9A8` / `#0E1512` |
| `arctic-silver` | light | `#F4F6FB` / `#FFFFFF` / `#EBEEF5` | `#1B2433` / `#5B6B80` | `#2563EB` / `#0D9488` / `#F8FAFC` |
| `rose-quartz` | dark | `#1A1218` / `#2A1E28` / `#352633` | `#F3E8F0` / `#B39AAB` | `#E8A0B8` / `#C4B0E8` / `#1A1218` |
| `cyber-pulse` | dark | `#101018` / `#1A1A28` / `#242436` | `#EEEAF8` / `#9B97B0` | `#A78BFA` / `#2EE9C5` / `#101018` |
| `desert-dusk` | dark | `#1A1410` / `#2A221A` / `#3A2E24` | `#F3E6D4` / `#B8A090` | `#E0A15A` / `#E8D5B0` / `#1A1410` |
| `lavender-nebula` | dark | `#161422` / `#221F32` / `#2C2940` | `#ECE8F8` / `#A39BB8` | `#B9A6F0` / `#7EC8E8` / `#161422` |

Taglines from the sample cards. Graphite Aurora: "Graphite, teal, and ice." Status colors stay distinct from the accent (success green, warning amber, error rose, info = highlight).

### How to add a theme later

Append one object to `THEMES` with every `THEME_TOKEN_KEYS` value, a unique kebab `id`, `scheme`, tagline, and mood. Gallery and apply pick it up. No component edits. Light schemes set `scheme: 'light'`. Run the token-key and contrast unit checks. OLED / custom editors stay unbuilt.

### Generated documents stay aurora

html-anything compact overlay, PromptHelper, htmldoc, and preview CSS keep `#11151B` / `#E5EDF5` / `#65D6C4` `#83B9FF` `#55C99A`. They do not read `data-chat-theme`. Grill write stays colour-free markdown.

## Risks / Trade-offs

- [Muted text fails AA on a dark page] → Body copy uses `--chat-text`; muted is captions only. Contrast test covers primary text vs page/card and on-accent vs accent for all eight.
- [FOUC to twilight then jump] → Inline boot script sets the saved id before CSS. `:root` fallback is Graphite Aurora only when the attribute is missing.
- [MUI and CSS disagree] → One registry. `getAdminTheme` takes the id, not a boolean mode.
- [AdminLayout stays charcoal] → Same event subscription as `App.js`.
- [Iframe products look like leftover aurora] → Accepted. Cross-origin embeds cannot inherit parent variables; duplicating eight palettes into five apps is a later change.
- [Legacy `light` users land on Arctic Silver] → Intentional. Forcing them to twilight would throw away an explicit light preference.
- [Unscoped CSS leaks into embeds] → Chat classes stay under `.skool-ai-chat` / existing component class names, not naked `body` paints keyed only on `data-chat-theme`.
- [Canvas still mint] → Orb and graph read `tokens.accent` / `tokens.highlight` on each apply (or computed CSS vars). Session swatches become the active theme's accent family.

## Migration Plan

1. Land the registry, CSS injection, boot script, and `resolveThemeId` (including `light` → `arctic-silver`).
2. Unscope `App.css` component rules; delete leftover dark/light blocks; point leftover hex at variables.
3. Wire MUI + both shells to the id; switch canvas/swatches.
4. Ship `AppearanceGallery` on User settings and the session-bar dialog.
5. Contrast + registry tests; browser-check all eight themes on chat, notes lists, and settings.

Rollback: revert the commit. Stored unknown ids already fall back to `twilight`. Operators who saved a new id and then roll back get Graphite Aurora via the invalid-id path.

## Open Questions

None. Sample cards supply taglines and mood; Graphite Aurora keeps live hexes; iframe theming is an explicit non-goal.
