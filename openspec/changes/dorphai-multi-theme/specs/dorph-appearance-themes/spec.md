# Spec Delta

## Purpose

Lets an operator pick a complete visual identity for the Dorph CRA app, keep Graphite Aurora as the default, and switch palettes instantly without reloading or touching application data.

## ADDED Requirements

### Requirement: Eight complete themes ship
The Dorph CRA app SHALL offer exactly these eight themes, each with its own full semantic palette: Graphite Aurora (default), Midnight Ocean, Emerald Forest, Arctic Silver, Rose Quartz, Cyber Pulse, Desert Dusk, and Lavender Nebula. A theme SHALL NOT be implemented as a primary-button recolor of Graphite Aurora.

#### Scenario: Default is Graphite Aurora
- **WHEN** an operator opens Dorph AI with no saved appearance id
- **THEN** Graphite Aurora is the active theme
- **AND** graphite, teal, and ice-blue tokens are in use

#### Scenario: Midnight Ocean is distinct
- **WHEN** the operator selects Midnight Ocean
- **THEN** page, sidebar, cards, chat bubbles, and accents all use the navy / electric-blue / cyan palette
- **AND** the primary button is not the only surface that changed

#### Scenario: Arctic Silver is light
- **WHEN** the operator selects Arctic Silver
- **THEN** the application uses a light silver / white / blue palette
- **AND** primary text stays dark on those light surfaces

### Requirement: Every theme implements the same semantic tokens
Every theme SHALL supply the same semantic token set: application, sidebar, navigation, and workspace backgrounds; elevated surfaces and cards; primary, secondary, and muted text; primary and secondary accents; borders and dividers; hover, active, and focus; primary and secondary buttons; inputs; user and assistant chat messages; code blocks; success, warning, error, and information; scrollbars; modal overlays; and tooltips.

#### Scenario: Shared token names
- **WHEN** a reviewer compares Graphite Aurora with Desert Dusk
- **THEN** both define the same token names
- **AND** only the values differ

#### Scenario: Status colors exist on every theme
- **WHEN** any of the eight themes is active
- **THEN** success, warning, error, and information tokens are defined
- **AND** they are not all copies of the primary accent

### Requirement: Theme changes apply without a reload
Selecting a theme SHALL update all theme-dependent surfaces in the open Dorph CRA app immediately. It SHALL NOT reload the page. It SHALL NOT clear chat history, uploaded files, agent sessions, or knowledge graph data.

#### Scenario: Switch while a thread is open
- **WHEN** an operator with a visible transcript selects Rose Quartz
- **THEN** header, sidebar, transcript, composer, and workspace update to Rose Quartz without a page reload
- **AND** the same messages, session, and attachments remain

### Requirement: Preference persists and invalid ids fall back
The selected theme id SHALL persist with the application's existing appearance storage key. The next visit SHALL restore that theme. An unknown, empty, or corrupt saved id SHALL fall back to Graphite Aurora.

#### Scenario: Restore after restart
- **WHEN** the operator selects Cyber Pulse and later reopens Dorph AI
- **THEN** Cyber Pulse is active without the operator choosing it again

#### Scenario: Unknown saved id
- **WHEN** the saved appearance id is not one of the eight themes
- **THEN** Graphite Aurora is applied
- **AND** the stored id is corrected to Graphite Aurora's id

#### Scenario: Legacy dark key
- **WHEN** the saved key is the legacy `dark` value
- **THEN** Graphite Aurora is applied

#### Scenario: Legacy light key
- **WHEN** the saved key is the legacy `light` value
- **THEN** Arctic Silver is applied

### Requirement: Appearance gallery lets the operator choose
User settings SHALL include an Appearance & Themes section. The chat session-bar settings cluster SHALL open the same gallery in a dialog. The gallery SHALL group themes into Dark and Light, show name and description, mark the active theme, and be usable with keyboard.

#### Scenario: Dark and Light groups
- **WHEN** the operator opens Appearance & Themes
- **THEN** Dark lists Graphite Aurora, Midnight Ocean, Emerald Forest, Rose Quartz, Cyber Pulse, Desert Dusk, and Lavender Nebula
- **AND** Light lists Arctic Silver

#### Scenario: Active indicator
- **WHEN** Graphite Aurora is active
- **THEN** its gallery card is marked as the current theme
- **AND** the other cards are not

#### Scenario: Keyboard select
- **WHEN** the operator moves focus through the gallery with the keyboard and activates Emerald Forest
- **THEN** Emerald Forest becomes the active theme
- **AND** the gallery remains usable without a pointer

### Requirement: Gallery cards preview the real chrome
Each theme card SHALL show a miniature of Dorph AI chrome using that theme's tokens: navigation, chat messages, a button, and a panel. The preview SHALL use the same semantic tokens as the live app, not a separate decorative palette.

#### Scenario: Card shows a mini shell
- **WHEN** the operator views the Midnight Ocean card
- **THEN** the card shows a compact navigation, user and assistant messages, a button, and a panel painted with Midnight Ocean tokens
- **AND** those preview colors match the live Midnight Ocean theme

### Requirement: Dorph CRA chrome follows the active theme
Header, session rail, chat transcript, markdown, code blocks, composer, attachment controls, Agent notes, Skills, DorphTools, DorphNotes, Notes & TODOs, Context & Knowledge, Knowledge Library, file upload, forms, buttons, tabs, dialogs, dropdowns, notifications, loading, and empty states in the Dorph CRA app SHALL use the active theme tokens. They SHALL NOT keep a hardcoded Graphite Aurora or purple paint once another theme is selected.

#### Scenario: Chat and workspace after a switch
- **WHEN** the operator selects Lavender Nebula
- **THEN** the header, session list, user and assistant bubbles, composer, and workspace pane use Lavender Nebula tokens

#### Scenario: DorphNotes lists after a switch
- **WHEN** the operator selects Desert Dusk and opens Timelines
- **THEN** the bento list, selected tile, and page background use Desert Dusk tokens

#### Scenario: No leftover purple chrome
- **WHEN** any of the eight themes is active
- **THEN** product chrome does not use `#8b5cf6` or `#e879f9` as page, accent, or highlight

### Requirement: Text stays readable
Primary text SHALL meet WCAG 2.1 AA contrast against application, card, and chat-message surfaces for every shipped theme. Primary filled buttons SHALL keep readable ink on the accent fill. Accent-only SHALL NOT be the only way to tell enabled from disabled.

#### Scenario: Arctic Silver body text
- **WHEN** Arctic Silver is active
- **THEN** primary text on the page and on cards meets WCAG 2.1 AA

#### Scenario: Dark-theme body text
- **WHEN** Graphite Aurora or Midnight Ocean is active
- **THEN** primary text on the page and on cards meets WCAG 2.1 AA

### Requirement: New themes do not require component edits
Adding a future theme SHALL mean registering one complete token object. UI components SHALL read semantic tokens only. This change SHALL NOT ship OLED Black, Monochrome, Solarized, Nordic Frost, Sunset, or a custom-theme editor.

#### Scenario: Components have no theme ids
- **WHEN** a reviewer inspects chat, notes, and settings components
- **THEN** they style from semantic tokens
- **AND** they do not branch on a hard-coded list of the eight theme ids

### Requirement: Out-of-scope surfaces stay put
Generated HTML documents, html-anything overlays, grill write, public Event Logs forms, pixel-art fixtures, and sibling product iframes SHALL NOT switch with the operator appearance theme.

#### Scenario: Generated document stays Graphite Aurora
- **WHEN** Arctic Silver is active and the operator opens a generated story HTML document
- **THEN** that document still uses the dark Graphite Aurora overlay

#### Scenario: Grill write stays colour-free
- **WHEN** the operator runs grill write under Cyber Pulse
- **THEN** the draft is structured markdown without colour codes

#### Scenario: Public form unchanged
- **WHEN** a visitor opens a public Event Logs form while an operator uses Rose Quartz
- **THEN** the public card is not restyled to Rose Quartz
