# Spec Delta

## MODIFIED Requirements

### Requirement: DorphNotes nav matches the live drawer
`README.md`, `docs/agents/00-architecture-overview.md`, `docs/agents/03-dorph.md`, and `dorph/README.md` SHALL describe DorphNotes navigation as Tasks, Timelines, Big notes, Research, Generic data, and Documents. `docs/agents/03-dorph.md` SHALL map those labels to `/dorphdata/case-tasks`, `/dorphdata/timelines`, `/dorphdata/big-notes`, `/dorphdata/research`, `/dorphdata/generic-data`, and `/dorphdata/documents`. Those documents SHALL NOT present Settings → Users or `/dorphdata/configuration/users` as a DorphNotes destination. They SHALL describe Documents as Articles and ScholarForge served from DorphNotes and backed by the bk document APIs.

#### Scenario: Reader looks up DorphNotes navigation
- **WHEN** a reader opens `docs/agents/03-dorph.md` or `dorph/README.md` to see DorphNotes modules
- **THEN** they find Tasks, Timelines, Big notes, Research, Generic data, and Documents
- **AND** they do not find Settings → Users as a nav item or a Users page route

#### Scenario: Old settings URLs are not a destination
- **WHEN** a reader searches the listed docs for where to administer users inside DorphNotes
- **THEN** the docs state that `/dorphdata/settings` and `/dorphdata/configuration` redirect to `/dorphdata/generic-data`
- **AND** they point new-account provisioning at Invite Signup
