# Spec Delta

## MODIFIED Requirements

### Requirement: Compact skill uses hex colours only
The compact html-anything injection MUST name accent colours as hex values only. It MUST NOT place a colour word immediately before a hex value (for example `cyan #38bdf8`). The injected text MUST still stay at or under 512 tokens (Unicode runes divided by four, rounding up).

#### Scenario: Hex only under budget
- **WHEN** the compact injected skill text is inspected
- **THEN** it contains `#65D6C4`, `#83B9FF`, and `#55C99A`
- **AND** it does not contain `cyan #38bdf8`, `violet #a78bfa`, `#38bdf8`, `#8b5cf6`, or `#e879f9`
- **AND** the token estimate is 512 or fewer
