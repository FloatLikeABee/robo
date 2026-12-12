package dorphgraph

import (
	"context"
	"fmt"
	"strings"

	"github.com/neo4j/neo4j-go-driver/v5/neo4j"
)

// ExploreNodeCap is the neighborhood size the UI can draw without a 3D library.
const ExploreNodeCap = 80

// GraphNode is one GraphRAG node for the Knowledge Library explorer.
type GraphNode struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Type    string `json:"type"`
	Summary string `json:"summary"`
}

// GraphEdge is one existing GraphRAG relation. Never invented from a file list.
type GraphEdge struct {
	From     string `json:"from"`
	To       string `json:"to"`
	Relation string `json:"relation"`
}

// CapExplore keeps at most cap nodes and drops edges whose ends were cut.
func CapExplore(nodes []GraphNode, edges []GraphEdge, cap int) ([]GraphNode, []GraphEdge) {
	if cap < 1 {
		cap = ExploreNodeCap
	}
	if len(nodes) > cap {
		nodes = nodes[:cap]
	}
	keep := make(map[string]struct{}, len(nodes))
	for _, n := range nodes {
		keep[n.ID] = struct{}{}
	}
	out := make([]GraphEdge, 0, len(edges))
	for _, e := range edges {
		if _, ok := keep[e.From]; !ok {
			continue
		}
		if _, ok := keep[e.To]; !ok {
			continue
		}
		out = append(out, e)
	}
	if nodes == nil {
		nodes = []GraphNode{}
	}
	return nodes, out
}

// ExploreNeighborhood returns Entity nodes, DESCRIBES chunks, and existing rels.
func (s *Store) ExploreNeighborhood(ctx context.Context, cap int) ([]GraphNode, []GraphEdge, error) {
	if s == nil {
		return nil, nil, fmt.Errorf("neo4j disabled")
	}
	if cap < 1 {
		cap = ExploreNodeCap
	}
	sess := s.session(ctx)
	defer sess.Close(ctx)

	entRes, err := sess.ExecuteRead(ctx, func(tx neo4j.ManagedTransaction) (any, error) {
		result, err := tx.Run(ctx, `
MATCH (n:Entity)
RETURN n.uid AS id, coalesce(n.title, '') AS title, coalesce(n.type, '') AS type, coalesce(n.summary, '') AS summary
LIMIT $cap
`, map[string]any{"cap": cap})
		if err != nil {
			return nil, err
		}
		var nodes []GraphNode
		for result.Next(ctx) {
			rec := result.Record()
			id := asString(recVal(rec, "id"))
			if id == "" {
				continue
			}
			nodes = append(nodes, GraphNode{
				ID:      id,
				Title:   asString(recVal(rec, "title")),
				Type:    asString(recVal(rec, "type")),
				Summary: clipRunes(asString(recVal(rec, "summary")), 280),
			})
		}
		return nodes, result.Err()
	})
	if err != nil {
		return nil, nil, err
	}
	nodes, _ := entRes.([]GraphNode)
	ids := make([]string, 0, len(nodes))
	for _, n := range nodes {
		ids = append(ids, n.ID)
	}
	if len(ids) == 0 {
		return []GraphNode{}, []GraphEdge{}, nil
	}

	edgeRes, err := sess.ExecuteRead(ctx, func(tx neo4j.ManagedTransaction) (any, error) {
		result, err := tx.Run(ctx, `
MATCH (a:Entity)-[r]->(b:Entity)
WHERE a.uid IN $ids AND b.uid IN $ids
RETURN a.uid AS fromUid, b.uid AS toUid, type(r) AS relation
`, map[string]any{"ids": ids})
		if err != nil {
			return nil, err
		}
		var edges []GraphEdge
		for result.Next(ctx) {
			rec := result.Record()
			from := asString(recVal(rec, "fromUid"))
			to := asString(recVal(rec, "toUid"))
			rel := asString(recVal(rec, "relation"))
			if from == "" || to == "" || rel == "" {
				continue
			}
			edges = append(edges, GraphEdge{From: from, To: to, Relation: rel})
		}
		return edges, result.Err()
	})
	if err != nil {
		return nil, nil, err
	}
	edges, _ := edgeRes.([]GraphEdge)

	remain := cap - len(nodes)
	if remain > 0 {
		chunkRes, err := sess.ExecuteRead(ctx, func(tx neo4j.ManagedTransaction) (any, error) {
			result, err := tx.Run(ctx, `
MATCH (c:Chunk)-[:DESCRIBES]->(e:Entity)
WHERE e.uid IN $ids
RETURN c.uid AS id, coalesce(c.text, '') AS text, e.uid AS entity
LIMIT $cap
`, map[string]any{"ids": ids, "cap": remain})
			if err != nil {
				return nil, err
			}
			var extra []GraphNode
			var describes []GraphEdge
			seen := map[string]struct{}{}
			for result.Next(ctx) {
				rec := result.Record()
				id := asString(recVal(rec, "id"))
				entity := asString(recVal(rec, "entity"))
				if id == "" || entity == "" {
					continue
				}
				if _, ok := seen[id]; ok {
					continue
				}
				seen[id] = struct{}{}
				text := asString(recVal(rec, "text"))
				title := clipRunes(text, 48)
				if title == "" {
					title = "Chunk"
				}
				extra = append(extra, GraphNode{
					ID:      id,
					Title:   title,
					Type:    "chunk",
					Summary: clipRunes(text, 280),
				})
				describes = append(describes, GraphEdge{From: id, To: entity, Relation: "DESCRIBES"})
			}
			return []any{extra, describes}, result.Err()
		})
		if err != nil {
			return nil, nil, err
		}
		if pair, ok := chunkRes.([]any); ok && len(pair) == 2 {
			if extra, ok := pair[0].([]GraphNode); ok {
				nodes = append(nodes, extra...)
			}
			if describes, ok := pair[1].([]GraphEdge); ok {
				edges = append(edges, describes...)
			}
		}
	}

	nodes, edges = CapExplore(nodes, edges, cap)
	return nodes, edges, nil
}

func recVal(rec *neo4j.Record, key string) any {
	v, _ := rec.Get(key)
	return v
}

func asString(v any) string {
	if v == nil {
		return ""
	}
	if s, ok := v.(string); ok {
		return s
	}
	return strings.TrimSpace(fmt.Sprint(v))
}

func clipRunes(s string, n int) string {
	r := []rune(strings.TrimSpace(s))
	if n < 1 || len(r) <= n {
		return string(r)
	}
	return string(r[:n-1]) + "…"
}
