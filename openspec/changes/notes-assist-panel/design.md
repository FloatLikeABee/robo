# Design

## Context

See proposal.md. `dorph/grill/app.html` paints a purple and cyan radial gradient on `#070b14`, gives suggestions a violet border, and sets `textarea { resize: vertical }`. `#stage` is a grid with an 8px gap, so Skip, Enough, and Next sit on the answer box. `main` uses `align-content: start`, so the rest of the iframe is empty gradient. `GrillModal` titles the dialog with MUI `primary.main` and then the page paints another "AI assist" heading. The page is a separate document, so it cannot read the operator theme.

## Goals / Non-Goals

**Goals:**

- One flat dark surface, one accent, a thread that fills the dialog, and a composer that stays at the bottom with a fixed answer box.

**Non-Goals:**

- Bridging the eight appearance themes into the iframe.
- Moving Skip, Enough, or Next out of the grill page. The MCP host has no dialog footer.
- Changing turns, Enough, or draft text.

## Decisions

### 1. Pin the composer, let the thread flex

**Choice:** `main` and `#stage` are columns that fill the iframe. A `.thread` element is `flex: 1`, `min-height: 0`, and `overflow: auto`. The composer (turn label, suggestion, question, textarea, button row) does not grow, so it stays at the bottom. The button row has `margin-top: 16px`. The textarea is `height: 128px` and `resize: none`.

**Why:** The empty band in the screenshot is unused iframe, not missing content. Putting the controls at the bottom of that band fills the dialog and separates them from the field.

**Alternative:** Grow the textarea to fill the gap. That makes the answer box the flexible thing the operator called out, and a long thread would push the buttons off screen.

### 2. One palette, no gradient

**Choice:** Drop the radial gradients and `--accent-2` / `--accent-3`. Background `#070b14`. Cards `#111827`. Borders and the primary button use `--accent: #38bdf8`. Suggestion and question share that border. The turn label uses `--muted` and is not uppercase. Dialog title color is `#e8eef7`. Cancel and Use this stay on `#38bdf8`.

**Why:** The dialog title is theme primary and the page is a second palette. The grill document cannot see the operator theme, and generated grill text stays on this fixed dark chrome.

**Alternative:** Post the active theme's CSS variables into the iframe. That tracks all eight themes and is a second styling path for a page that is also the MCP app.

### 3. One heading in the SPA

**Choice:** When `surface === "spa"`, hide the page `h1` with the start form. The status line can stay. The MCP host still shows the page heading because it has no dialog title.

**Why:** The screenshot shows the title twice. Hiding it in both hosts would leave the MCP app untitled.

## Risks / Trade-offs

- [Fixed dark chrome] The assist dialog does not follow Arctic Silver or the other appearance themes → it matches the dialog surface we already hardcode, and the draft text stays colour-free.
- [Composer at the bottom] A single short question leaves a gap above the composer → that gap is the thread area, which is the space a longer conversation uses.

## Migration Plan

1. Change `app.html` and `GrillModal` together so the iframe and the page agree on a full-height column.
2. No data migration. Rollback is reverting those two files.

## Open Questions

None.
