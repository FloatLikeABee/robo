# Spec Delta

## Purpose

Lets operators inspect Knowledge Library GraphRAG as an interactive entity graph inside Context & Knowledge, without a separate Files workspace or a full Bloom clone.

## ADDED Requirements

### Requirement: Knowledge Library has a graph view
The Knowledge Library panel SHALL offer List and Graph. List keeps the existing file rows. Graph SHALL render nodes and edges from the GraphRAG store in the same pane. Dorph AI SHALL NOT add a Files tab for this.

#### Scenario: Switch to graph
- **WHEN** the operator opens Context & Knowledge → Knowledge Library and chooses Graph
- **THEN** the pane shows an interactive graph of knowledge entities
- **AND** List remains available
- **AND** there is no Files workspace tab

### Requirement: Graph data comes from GraphRAG
Graph view SHALL load nodes and edges from the existing Neo4j-backed GraphRAG store through a Dorph-authenticated graph explore API. Node count SHALL be capped. When Neo4j is disabled or empty, Graph SHALL show an English empty or unavailable state and leave List usable.

#### Scenario: Neo4j healthy with entities
- **WHEN** GraphRAG is enabled and entities exist
- **THEN** the explore response includes nodes with id, title, and type, plus edges with from, to, and relation
- **AND** the canvas draws those nodes and edges

#### Scenario: GraphRAG off
- **WHEN** Neo4j is disabled or the explore call fails
- **THEN** Graph shows that the graph is unavailable
- **AND** the file list still works

### Requirement: Clicking a node shows detail
Selecting a graph node SHALL show its title, type, and summary or text excerpt in a detail strip in the same pane. The explorer SHALL NOT add a third inspector column or an entity-tree sidebar.

#### Scenario: Select an entity
- **WHEN** the operator clicks a node
- **THEN** a detail strip in the Knowledge Library pane shows that node’s title and type
- **AND** the layout stays List/Graph in one pane, not a three-column Bloom shell
