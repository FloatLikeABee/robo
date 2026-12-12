# Spec Delta

## Purpose

Keeps operator chrome on a purple-analog accent set so highlights sit next to violet instead of fighting it with orange or navy.

## ADDED Requirements

### Requirement: Second accent is analog magenta
Operator twilight chrome SHALL use `#8b5cf6` as the primary accent and `#e879f9` as the second accent. It SHALL NOT use `#f97316` or `#fb923c` as operator accents.

#### Scenario: Highlight is fuchsia
- **WHEN** an operator looks at a highlight border, secondary button, or chat highlight token
- **THEN** that accent is `#e879f9` or a lighter fuchsia in the same hue
- **AND** it is not orange `#f97316`

### Requirement: Navy and cyan are not operator accents
Operator chrome SHALL NOT use `#2563eb`, `#1e3a8a`, `#38bdf8`, or `#3b82f6` as accents, nav fills, or session borders. Cool blue SHALL NOT appear as a second brand color beside violet.

#### Scenario: No leftover blue accent
- **WHEN** a reviewer inspects twilight operator tokens and session/assistant borders
- **THEN** they do not find `#2563eb`, `#1e3a8a`, `#38bdf8`, or `#3b82f6` used as accents

### Requirement: Generated overlay matches chrome
HTML-generation overlay accents SHALL be `#8b5cf6`, `#a78bfa`, and `#e879f9`. Grill write SHALL stay colour-free markdown.

#### Scenario: Overlay hexes
- **WHEN** Dorph builds a generated-document prompt overlay
- **THEN** the named accents are `#8b5cf6`, `#a78bfa`, and `#e879f9`
- **AND** the grill write prompt still has no colour codes

### Requirement: Public Event Logs stay
Public Event Logs submit cards SHALL keep their existing public-form colors. This analog retint SHALL apply to operator chrome, not the public form.

#### Scenario: Public form unchanged
- **WHEN** a visitor opens a public Event Logs form
- **THEN** the card is not restyled to the operator analog accent set
