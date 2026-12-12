# Spec Delta

## ADDED Requirements

### Requirement: Generated pages use Obsidian hexes
HTML documents Dorph generates SHALL use page `#11151B` and body text `#E5EDF5`. Accent colors SHALL include `#65D6C4`, `#83B9FF`, and `#55C99A`. They SHALL NOT use `#221c34`, `#8b5cf6`, or `#e879f9` as page or accent.

#### Scenario: Story or research HTML
- **WHEN** Dorph renders a story, research note, timeline, or case task as HTML
- **THEN** the page background is `#11151B`
- **AND** the stylesheet names `#65D6C4` and `#83B9FF`
- **AND** it does not use `#8b5cf6` or `#e879f9` as accents
