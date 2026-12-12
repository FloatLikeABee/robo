# Design

## Context

See proposal.md for motivation. Twilight already uses page `#221c34`, tiles `#322a4a`, and primary `#8b5cf6`. Secondary/highlight is still orange `#f97316`; leftover navy/cyan (`#2563eb`, `#1e3a8a`, `#38bdf8`) remains in chat fallbacks, Content Maker light leftovers, Project, AI tools, and Stick notes. Timelines, Big notes (drawer label Stories), and Research share a dense left `List`. Stick notes are pastel Post-its.

## Goals / Non-Goals

**Goals:**

- One analog accent map for operator twilight, then bento rails and Stick notes that use it.
- Shared left-rail markup so the three master-detail pages do not drift.

**Non-Goals:**

- New modules, restoring StoryBoard as a separate Stories app, or a Files workspace.
- Public Event Logs form colors.
- Grill markdown color.
- Pixel-art sample hexes inside `pixelGrid` fixtures (content, not chrome).

## Decisions

### Analog magenta instead of complementary orange
Orange is complementary tension against violet. Analogous neighbors (violet → magenta → fuchsia) keep a low-tension flow ([Analogous Color Palettes](https://icolorpalette.com/analogous-color-palette/), [Purple Magenta Color Palette Ideas](https://www.media.io/color-palette/purple-magenta-color-palette.html)). Material tertiary can be a pink near purple rather than peach ([Color roles - Material Design 3](https://m3.material.io/styles/color/roles)).

**Choice:** `--chat-highlight: #e879f9` (fuchsia-400), `--chat-highlight-soft: #f0abfc`. Keep `#8b5cf6` / `#a78bfa`. Do not use neon `#ff00ff`.

**Alternative considered:** Muted gold. Still reads as orange-family warmth. Rejected.

### Drop navy/cyan as a second brand
Cool blue next to violet splits the brand. Replace operator uses of `#2563eb`, `#1e3a8a`, `#38bdf8`, `#3b82f6` with `#7c3aed` / `#8b5cf6` / `#a78bfa`. MUI `secondary.main` becomes `#e879f9` so drawer icons stop rendering orange.

### Shared bento rail for three lists
Timelines, Big notes, and Research copy the same 300px `List`. One `BentoMasterRail` (items, selected id, skeleton, empty copy) with stacked tiles: 16px radius, 8px gap, `#322a4a` face, page `#221c34` showing through, selected 1px `#e879f9` edge. Matches bento gutters of 16px / 8px and 16–24px corners ([Bento Grid -- Design Aesthetic Reference](https://chrislemke.github.io/website_designs/examples/Bento_Grid.html), [Bento Grid Layouts](https://deepakrajdandu.in/blogs/bento-grid-layouts)). First load: skeleton tiles, not `CircularProgress` alone.

**Alternative considered:** Asymmetric multi-span grid in the 300px rail. Too tall for a master list. Stacked equal tiles are enough.

### Stick notes: dark analog tiles, not Post-its
Keep the square card grid. Faces become dusk violets/magentas; title bars a step lighter; ink `#f4f0fa`. Gap 8px, radius 16px. Drop `#fde68a` / `#fdba74` / `#93c5fd` / `#67e8f9` paper.

### Overlay follows chrome
Update `htmlskill_condensed.md`, `PromptHelper`, `htmldoc` CSS, and preview helpers to `#8b5cf6 #a78bfa #e879f9`. Grill write stays colour-free.

## Risks / Trade-offs

- [Fuchsia on `#322a4a` fails contrast] → Use fuchsia on borders and title bars; body ink stays `#f4f0fa` on dark tiles.
- [Tests still pin `#f97316` / `#38bdf8`] → Update operator-accent assertions; keep grill bans of named `cyan #38bdf8`.
- [Operators liked orange chat borders] → Owner asked to drop orange; analog highlight is the replacement.

## Migration Plan

1. Swap twilight tokens and MUI secondary; grep-replace operator orange/navy/cyan.
2. Point generated overlays at the analog triad; keep grill colour-free.
3. Add `BentoMasterRail`; wire Timelines, Big notes, Research; skeleton on first load.
4. Retint Stick notes palettes and text.
5. Run accent, rail, and stick-note checks.

Rollback: revert the commit. No data migration.
