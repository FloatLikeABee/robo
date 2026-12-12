# Spec Delta

## Purpose

Gives Pewdysseus a local vector store so document and research search can start, without making the rest of the Dorph stack wait on Docker.

## ADDED Requirements

### Requirement: Chroma starts with Pewdysseus when Docker is available
When the operator starts Pewdysseus and the Docker CLI can run, the launcher MUST start the Pewdysseus Chroma service bound to `127.0.0.1:8100` before the Pewdysseus process is treated as started.

#### Scenario: Docker is installed
- **WHEN** the operator runs `./start-all.sh start pewdysseus` and `docker` is on the path
- **THEN** Chroma is started from the Pewdysseus compose file
- **AND** it listens on `127.0.0.1:8100`

### Requirement: Missing Docker does not block Pewdysseus
If the Docker CLI is not available, Pewdysseus MUST still start. The launcher MUST say that vector search is off. The default `all` stack MUST NOT fail because Chroma did not start.

#### Scenario: No Docker
- **WHEN** the operator starts Pewdysseus and `docker` is not on the path
- **THEN** the Pewdysseus process still starts
- **AND** the launcher prints that vector search is off
