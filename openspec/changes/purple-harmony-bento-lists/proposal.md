# Proposal

## Why

Orange and navy/cyan sit opposite or far from our violet, so they fight the purple UI instead of supporting it. Timelines, Stories (Big notes), Research, and Stick notes still use dense lists or Post-it colors, so they do not match the dark bento tiles used elsewhere.

## What Changes

- **BREAKING (accents):** Replace operator orange (`#f97316`) and navy/cyan (`#2563eb`, `#1e3a8a`, `#38bdf8`, `#3b82f6`) with analogous magenta/lilac next to `#8b5cf6`. Keep page `#221c34` and tiles `#322a4a`. Second accent is fuchsia `#e879f9`, not neon `#ff00ff`.
- Align generated-document overlay accents with that same analog set. Grill write stays colour-free markdown.
- Turn the left item lists on Timelines, Stories (Big notes), and Research into stacked bento tiles (16px corners, 8px/16px gaps, page showing through). First load uses skeletons, not a spinner-only rail.
- Restyle Stick notes as dark analog bento tiles with light ink. Drop yellow/orange/cyan sticky faces.
- Public Event Logs forms stay as they are. Do not restore a Files workspace.

## Capabilities

### New Capabilities

- `twilight-accent-harmony`: Operator chrome uses a purple-analog accent set. Orange and navy/cyan are not operator accents.
- `notes-bento-lists`: Timelines, Stories (Big notes), Research left lists, and Stick notes are bento tiles on a darker page.

### Modified Capabilities

- `html-anything-base-skill`: Compact overlay accents must be the analog hex set, not cyan `#38bdf8` or orange `#f97316`.

## Impact

- Dorph AI tokens (`App.css`, `theme.js`, session borders, assistant highlight).
- DorphNotes Timelines, Big notes, Research rails, Stick notes palettes, drawer secondary icons.
- Content Maker / Event Logs / AI tools / Project dark tokens that still use orange or blue accents.
- `pkg/dorphai` compact overlay, `PromptHelper`, `htmldoc` theme, preview CSS.
- Tests that pin `#f97316` or `#38bdf8` as product accents.
