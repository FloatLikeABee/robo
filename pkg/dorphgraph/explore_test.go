package dorphgraph

import "testing"

func TestCapExploreDropsDanglingEdges(t *testing.T) {
	nodes := []GraphNode{{ID: "a"}, {ID: "b"}, {ID: "c"}}
	edges := []GraphEdge{
		{From: "a", To: "b", Relation: "REL"},
		{From: "b", To: "c", Relation: "REL"},
	}
	gotN, gotE := CapExplore(nodes, edges, 2)
	if len(gotN) != 2 {
		t.Fatalf("nodes %d, want 2", len(gotN))
	}
	if len(gotE) != 1 || gotE[0].From != "a" || gotE[0].To != "b" {
		t.Fatalf("edges %+v", gotE)
	}
}

func TestCapExploreDoesNotInventFileEdges(t *testing.T) {
	files := []GraphNode{{ID: "file-1", Title: "notes.md", Type: "file"}}
	gotN, gotE := CapExplore(files, nil, ExploreNodeCap)
	if len(gotN) != 1 {
		t.Fatalf("nodes %d", len(gotN))
	}
	if len(gotE) != 0 {
		t.Fatalf("invented edges from a file list: %+v", gotE)
	}
}
