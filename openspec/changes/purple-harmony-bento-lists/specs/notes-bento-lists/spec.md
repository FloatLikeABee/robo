# Spec Delta

## Purpose

Presents Timelines, Stories (Big notes), Research, and Stick notes as dark bento tiles so those modules match the rest of the operator chrome.

## ADDED Requirements

### Requirement: Left lists are stacked bento tiles
The left item lists on Timelines, Stories (Big notes), and Research SHALL be stacked tiles on a darker page. Each item SHALL be its own rounded tile. The list SHALL NOT be a dense unpadded row list inside one paper slab.

#### Scenario: Open Timelines
- **WHEN** an operator opens Timelines with at least one item
- **THEN** each timeline is a separate tile with about 16px corners
- **AND** the page background shows through the gaps

#### Scenario: Open Stories
- **WHEN** an operator opens Stories (Big notes) with at least one note
- **THEN** each note is a separate tile in the left list
- **AND** the list is not a dense unpadded MUI-style row stack

#### Scenario: Open Research
- **WHEN** an operator opens Research with at least one job
- **THEN** each job is a separate tile in the left list

### Requirement: Rail spacing uses the 8px scale
Gaps and padding on those left lists SHALL be multiples of 8 pixels. A tap target SHALL be at least 40 pixels tall.

#### Scenario: Tile gap
- **WHEN** two items sit in the left list
- **THEN** the space between tiles is 8 or 16 pixels

### Requirement: First rail load uses a skeleton
When one of those left lists is loading with no items yet, the rail SHALL show skeleton tiles. It SHALL NOT show only a centered spinner.

#### Scenario: Empty loading rail
- **WHEN** Timelines, Stories (Big notes), or Research has not returned its list yet
- **THEN** the operator sees placeholder tiles
- **AND** they do not see only a spinner in that rail

### Requirement: Stick notes are dark analog tiles
Stick notes SHALL sit on the darker page as square bento tiles with light ink. Faces SHALL use dusk purple, lilac, or magenta. They SHALL NOT use yellow, orange, or cyan sticky-note paper with dark ink.

#### Scenario: Stick note grid
- **WHEN** an operator opens Stick notes
- **THEN** each note is a dark analog tile with light title and body text
- **AND** the faces are not yellow, orange, or cyan paper
