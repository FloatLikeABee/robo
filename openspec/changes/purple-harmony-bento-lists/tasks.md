# Tasks

## 1. Analog accents

- [x] 1.1 Set twilight `--chat-highlight` to `#e879f9` and drop operator `#f97316` / `#fb923c`. Verify Dorph `theme.js` secondary and session/assistant highlight borders use fuchsia, not orange.
- [x] 1.2 Replace operator navy/cyan accents (`#2563eb`, `#1e3a8a`, `#38bdf8`, `#3b82f6`) in Dorph AI, Content Maker dark, Event Logs operator, AI tools, and Project chrome with `#7c3aed` / `#8b5cf6` / `#a78bfa`. Verify those four blues are gone from operator tokens (leave public Event Logs forms and pixel-art fixtures).
- [x] 1.3 Add or update a small accent check that fails if operator twilight still names `#f97316` or `#38bdf8` as a chat highlight/accent. Verify that check passes.

## 2. Generated overlay

- [x] 2.1 Point `htmlskill_condensed.md`, `PromptHelper`, `htmldoc` theme, and preview CSS at `#8b5cf6 #a78bfa #e879f9`. Verify compact skill tests expect those hexes, ban `#38bdf8` / `#f97316`, and stay ≤512 tokens. Grill write stays colour-free.

## 3. Bento master rails

- [x] 3.1 Add one shared left-rail of stacked bento tiles (16px corners, 8px gap, dark tile, page showing through, selected fuchsia edge, skeleton on first load). Verify a unit check covers gap, radius, and skeleton class.
- [x] 3.2 Wire Timelines, Stories (Big notes), and Research to that rail instead of a dense `List` in a paper slab. Verify none of those three pages mounts `ListItemButton` for the master list and each shows skeleton tiles while empty-loading.

## 4. Stick notes

- [x] 4.1 Retint Stick notes faces and title bars to dusk purple/lilac/magenta with `#f4f0fa` ink. Verify `stickNotes` palettes contain no yellow, orange, or cyan paper and the grid uses 8px gap plus 16px corners.

## Workflow follow-up

- Archive the change after review with `/opsx:archive`.
