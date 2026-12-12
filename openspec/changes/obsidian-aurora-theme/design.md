# Design

## Context

See proposal.md for motivation. Operator chrome is still the twilight CSS block on `html[data-chat-theme='twilight']` plus MUI `theme.js`. Values are dusk purple (`#221c34` / `#8b5cf6` / `#e879f9`), 2px fuchsia session edges, and purple gradients on contained buttons. `BentoMasterRail` already exists; it only needs new face and selected colors. Generated overlay hexes currently name that same purple triad. Product UIs stay dark-only. Grill write stays colour-free.

## Goals / Non-Goals

**Goals:**

- One token map on the existing twilight attribute, then restyle the live shell, notes lists, and sibling operator tokens from those variables.
- Keep every control. Change paint, spacing, and type scale — not the component tree.

**Non-Goals:**

- New theme attribute, light/dark switch, Geist/Inter npm fonts, `@layer` rewrite of `App.css`, or a new design-system package.
- Restoring a Files workspace or launching DorphUtils from Dorph chrome.
- Public Event Logs form colors, pixel-art fixture hexes, grill markdown color.

## Decisions

### Remap `--chat-*`, do not add a theme id
Embeds, tests, and `theme.js` already key off `data-chat-theme='twilight'`. Renaming the attribute is churn. Put Obsidian & Aurora on the same names: page `#11151B`, panel `#151B23`, surface `#191F28`, elevated `#242D38`, border `#34404D`, text `#E5EDF5` / `#91A0B1`, `--chat-accent: #65D6C4`, `--chat-highlight: #83B9FF`, `--chat-on-accent: #11151B`. Add `--chat-success`, `--chat-warning`, `--chat-error` once. Components that still hard-code violet fall back to `var(--chat-accent)`.

**Alternative considered:** A new `obsidian` theme id plus a picker. Rejected — dark-only, no switch.

### Semantic tokens only, one tier
Modern CSS prefers custom properties over scattered literals, and warns against inventing four token tiers for a small app. Keep the existing `--chat-*` semantic set. Do not introduce `--color-teal-400` plus `--ui-button-bg-primary-hover` layers.

**Alternative considered:** New `tokens.css` with primitive/semantic/component tiers. Extra files, same paint.

### No webfont
`index.css` already uses system-ui / Segoe UI / Roboto. Adding Inter or Geist is a dependency and a font-download. Keep the system stack; tighten MUI type scale and use `ui-monospace` for code (already in chat). Overlay HTML stays Arial as the generated-document spec requires.

**Alternative considered:** `@font-face` Geist Sans. Rejected under YAGNI and the no-new-deps rule.

### Dial glass and glow back
Earlier twilight work raised blur and 2px fuchsia glows. This palette is charcoal + sparse light. Drop extra `backdrop-filter` layers and 2px glows. Surfaces are opaque `#191F28` / `#242D38` with 1px `#34404D`. Selected / focus is 1px `#65D6C4`. Transitions 160ms on color and border only; honor `prefers-reduced-motion`.

**Alternative considered:** Keep frost so the mesh shows through. The mesh plus purple is the fatigue. Charcoal slabs are the point.

### Solid mint actions, quiet bubbles
Primary contained buttons and send: solid `#65D6C4` with `#11151B` ink, no gradient. User bubbles: elevated charcoal plus a thin ice-blue leading edge, not a mint slab. Assistant: surface + 1px border. Links and secondary highlights: `#83B9FF`. Status still uses icon or text, not color alone.

**Alternative considered:** Mint-filled user bubbles. Too much accent, worse for long threads.

### Keep `BentoMasterRail`, retint only
Stacked 16px / 8px tiles stay. Face `#242D38`, page `#11151B` in the gap, selected 1px mint. Stick notes: charcoal faces, `#E5EDF5` ink, title bars `#3AA99A` / `#3B6FB0` / `#242D38` (dark enough for light ink). Drop remaining purple palettes.

### Overlay follows chrome
`htmlskill_condensed.md` (byte-match vendor condensed), PromptHelper, htmldoc, preview CSS, Project generated HTML: dark `#11151B`, text `#E5EDF5`, accents `#65D6C4 #83B9FF #55C99A`. Compact ≤512 tokens. Grill write stays colour-free.

### Sibling operator apps, not DorphUtils
Content Maker dark, Event Logs operator, AI tools, and Project already mirror twilight hexes. Retint their token files. Leave `dorph-utils/`, public Event Logs forms, and `pixelGrid` fixtures.

## Risks / Trade-offs

- [Muted `#91A0B1` on `#11151B` fails AA] → Body copy stays `#E5EDF5`; muted is captions only. Raise muted if contrast check fails.
- [Mint fill with light ink fails] → `--chat-on-accent` is `#11151B`.
- [Unarchived purple-harmony tests still pin fuchsia] → Rewrite `twilightAccent`, overlay, bento selected-edge, and stick-note palette checks in this change.
- [Iframe Event Logs / Content Maker lag the parent] → Same token hexes in those apps' CSS variables, not parent injection (cross-origin).

## Migration Plan

1. Remap twilight CSS variables and MUI palette; kill purple gradients and 2px glows.
2. Restyle shell, transcript, composer, knowledge pane from those variables.
3. Retint bento rail, Stick notes, sibling operator tokens.
4. Point overlay and generated HTML at the Aurora triad; keep grill colour-free.
5. Update accent tests; browser-check chat, notes lists, Stick notes, one sibling embed.

Rollback: revert the commit. No data migration.
