# Tasks

## 1. Registry

- [x] 1.1 Add `dorph/frontend/src/lib/themes/registry.js` with the eight themes, `THEME_TOKEN_KEYS`, Graphite Aurora as `twilight` default, and `resolveThemeId` (`dark`/empty/unknown/`graphite-aurora` → `twilight`, `light` → `arctic-silver`). Verify a unit test asserts eight ids, identical token keys, those migrations, and Graphite Aurora page `#11151B` / accent `#65D6C4`.
- [x] 1.2 Document how to add a theme in the registry header (append one object, no component edits, `scheme: 'light'` when needed). Update `openspec/project.md` so Dorph AI is a multi-theme app with Graphite Aurora default, not dark-only twilight. Verify the comment names `THEME_TOKEN_KEYS` and project.md no longer says there is no theme switch.

## 2. CSS tokens

- [x] 2.1 Generate `[data-chat-theme='<id>'] { --chat-*: ... }` from the registry, inject it once, and keep Graphite Aurora on `:root` as fallback. Verify a unit or DOM check that a `data-chat-theme="midnight-ocean"` node gets navy page/accent tokens without changing `document.documentElement`.
- [x] 2.2 Unscope `App.css` component rules so they use `var(--chat-*)` instead of `html[data-chat-theme='twilight']` prefixes. Delete leftover `dark` / `light` palettes and `html[data-chat-theme='light']` overrides. Verify `App.css` has no `html[data-chat-theme='twilight'] .assistant-bubble` (or sibling) prefix and no incomplete light palette block.
- [x] 2.3 Replace leftover chrome hex in Dorph CRA CSS (`App.css`, Forms CSS, bento selected edge) with semantic variables. Verify those files do not use `#8b5cf6` / `#e879f9` as chrome and that `#65D6C4` is not hard-coded on components outside the twilight registry values.

## 3. Apply, persist, shells

- [x] 3.1 Implement `applyTheme(id)` (attribute, `color-scheme`, persist `skool-ai-chat-theme`, dispatch `dorph-chat-theme`) and a tiny boot script in `dorph/frontend/public/index.html`. Verify apply writes the resolved id, the boot script maps `light` → `arctic-silver` and default → `twilight`, and a refresh keeps the saved theme.
- [x] 3.2 Point `chatTheme.js` / `SkoolAiChat.js` / `App.js` at `resolveThemeId` + `applyTheme`. Drop the `dark|light|twilight` allowlist so new ids update MUI. Verify `App.js` rebuilds MUI for `rose-quartz` and chatTheme tests expect `light` → Arctic Silver.
- [x] 3.3 Subscribe `AdminLayout.js` to `dorph-chat-theme` and stop forcing `themeMode = 'dark'`. Verify User settings / DorphNotes chrome follows the active theme id instead of `getAdminTheme('dark')`.

## 4. MUI and canvas

- [x] 4.1 Rebuild `getAdminTheme(themeId)` from registry tokens (`scheme`, accent, surfaces, on-accent). Verify dark themes have no contained-primary gradient and Arctic Silver uses dark ink on light paper.
- [x] 4.2 Drive `activityOrb`, `knowledgeGraph`, session swatches, and remaining JS mint fills from the active theme tokens. Verify orb/graph tests read accent/highlight from the theme object, not a mint literal that ignores Cyber Pulse.

## 5. Gallery

- [x] 5.1 Build `AppearanceGallery`: Dark / Light groups, name, tagline, mood, four swatches, CSS mini-shell (nav, messages, button, panel), `aria-checked`, keyboard. Verify eight cards, Arctic Silver alone under Light, and activating Emerald Forest calls `applyTheme('emerald-forest')`.
- [x] 5.2 Mount the gallery on User settings and in a dialog from the session-bar settings cluster. Verify both doors switch the live app without a reload and without clearing the open transcript.

## 6. Contrast and overlay freeze

- [x] 6.1 Add a contrast check that primary text vs page/card and on-accent vs accent meet WCAG 2.1 AA for all eight themes. Verify the check fails if Arctic Silver body ink is light or a dark theme uses white ink on a pale accent.
- [x] 6.2 Leave html-anything overlay, PromptHelper, htmldoc, preview CSS, grill write, public Event Logs forms, and pixel-art fixtures on Graphite Aurora / colour-free. Verify compact overlay tests still expect `#11151B` / `#65D6C4` `#83B9FF` `#55C99A` and grill write stays without colour codes.

## 7. Integration

- [x] 7.1 Browser-check all eight themes on chat (header, bubbles, composer, workspace), Timelines bento, User settings, and the gallery dialog; confirm persistence after reload; confirm a generated HTML document stays dark Graphite Aurora under Arctic Silver. Verify Dorph frontend tests pass.

## Workflow follow-up

- Archive the change after review with `/opsx:archive`.
