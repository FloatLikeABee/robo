# Tasks

## 1. Tokens

- [x] 1.1 Remap `html[data-chat-theme='twilight']` to Obsidian & Aurora (`#11151B` page, `#191F28` surface, `#242D38` elevated, `#34404D` border, `#E5EDF5` / `#91A0B1` text, `#65D6C4` accent, `#83B9FF` highlight, `#11151B` on-accent). Drop 2px glow borders and purple gradients. Verify `twilightAccent.test.js` expects mint/ice-blue and fails if `#8b5cf6` or `#e879f9` is still the chat accent/highlight.
- [x] 1.2 Point Dorph `theme.js` dark primary at `#65D6C4`, secondary at `#83B9FF`, paper at charcoal, and contained buttons at solid mint (no gradient). Verify `theme.js` has no dark `linear-gradient` on contained primary/secondary.

## 2. Agent shell

- [x] 2.1 Restyle header, session rail, user/assistant bubbles, markdown/code/tables, and composer from those tokens: 1px borders, charcoal bubbles, mint send, mint focus. Verify selected session and composer focus are 1px `#65D6C4`, and neither message type is a saturated color slab.
- [x] 2.2 Paint Notes & TODOs and Context & Knowledge with the same page/surface/border tokens. Verify both tabs remain, there is no Files tab, and pane chrome is not leftover violet.

## 3. Notes lists

- [x] 3.1 Retint `BentoMasterRail` faces to `#242D38` and selected edge to 1px `#65D6C4`. Retint Stick notes to charcoal faces with `#E5EDF5` ink. Verify the rail unit check and `stickNotes` palettes contain no yellow, orange, cyan, or violet paper.

## 4. Overlay

- [x] 4.1 Point `htmlskill_condensed.md`, PromptHelper, htmldoc, and preview CSS at dark `#11151B`, text `#E5EDF5`, accents `#65D6C4 #83B9FF #55C99A`. Verify compact skill tests expect those hexes, ban `#8b5cf6` / `#e879f9` / `#38bdf8`, stay ≤512 tokens, and grill write stays colour-free.

## 5. Sibling operator chrome

- [x] 5.1 Retint Content Maker dark, Event Logs operator, AI tools, and Project token files to the same hexes. Verify operator tokens no longer name `#8b5cf6` / `#e879f9` as brand accents, and public Event Logs forms plus pixel-art fixtures are untouched.

## Workflow follow-up

- Archive the change after review with `/opsx:archive`.
