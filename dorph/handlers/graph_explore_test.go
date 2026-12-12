package handlers

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestGraphExploreUnavailableWithoutNeo4j(t *testing.T) {
	t.Setenv("DORPH_GRAPH_ENABLED", "false")
	gin.SetMode(gin.TestMode)
	h := &Handlers{}
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest(http.MethodGet, "/api/graph/explore", nil)
	h.GraphExplore(c)
	if w.Code != http.StatusOK {
		t.Fatalf("status %d body %s", w.Code, w.Body.String())
	}
	var body map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["available"] != false {
		t.Fatalf("available=%v, want false", body["available"])
	}
	nodes, _ := body["nodes"].([]any)
	edges, _ := body["edges"].([]any)
	if len(nodes) != 0 || len(edges) != 0 {
		t.Fatalf("expected empty neighborhood, got %s", w.Body.String())
	}
	if _, ok := body["files"]; ok {
		t.Fatalf("invented file-list edges: %s", w.Body.String())
	}
}
