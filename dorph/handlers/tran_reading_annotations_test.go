package handlers

import (
	"database/sql"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	dorphdb "idongivaflyinfa/db"

	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"
)

func readingAnnotationRouter(h *Handlers) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(func(c *gin.Context) {
		c.Set("auth_email", c.GetHeader("X-Test-Email"))
		c.Next()
	})
	r.GET("/api/tran/reading-annotations", h.GetReadingAnnotations)
	r.PUT("/api/tran/reading-annotations", h.PutReadingAnnotations)
	return r
}

func TestReadingAnnotationsOwnerIsolationAndTimelineHTML(t *testing.T) {
	db, err := sql.Open("sqlite", "file:"+strings.ReplaceAll(t.Name(), "/", "-")+"?mode=memory&cache=shared")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if _, err = db.Exec(`CREATE TABLE reading_annotation (
		owner_key TEXT NOT NULL,
		surface TEXT NOT NULL,
		record_id TEXT NOT NULL,
		marks_json TEXT NOT NULL DEFAULT '[]',
		PRIMARY KEY (owner_key, surface, record_id)
	)`); err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(`CREATE TABLE timeline (id INTEGER PRIMARY KEY, html_content TEXT)`); err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(`INSERT INTO timeline (id, html_content) VALUES (7, '<p>keep</p>')`); err != nil {
		t.Fatal(err)
	}
	h := &Handlers{TranMySQL: &dorphdb.TranSQL{DB: db}}
	r := readingAnnotationRouter(h)

	put := httptest.NewRequest(http.MethodPut, "/api/tran/reading-annotations", strings.NewReader(`{"surface":"timeline","record_id":"7","marks":[{"id":"h1","text":"note"}]}`))
	put.Header.Set("Content-Type", "application/json")
	put.Header.Set("X-Test-Email", "alice@local")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, put)
	if w.Code != http.StatusOK {
		t.Fatalf("put: %d %s", w.Code, w.Body.String())
	}

	bob := httptest.NewRequest(http.MethodGet, "/api/tran/reading-annotations?surface=timeline&record_id=7", nil)
	bob.Header.Set("X-Test-Email", "bob@local")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, bob)
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"marks":[]`) {
		t.Fatalf("bob: %d %s", w.Code, w.Body.String())
	}

	alice := httptest.NewRequest(http.MethodGet, "/api/tran/reading-annotations?surface=timeline&record_id=7", nil)
	alice.Header.Set("X-Test-Email", "alice@local")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, alice)
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "note") {
		t.Fatalf("alice: %d %s", w.Code, w.Body.String())
	}

	var html string
	if err = db.QueryRow(`SELECT html_content FROM timeline WHERE id = 7`).Scan(&html); err != nil {
		t.Fatal(err)
	}
	if html != "<p>keep</p>" {
		t.Fatalf("timeline html changed: %s", html)
	}
}

func TestReadingAnnotationsRejectMissingSurfaceOrRecord(t *testing.T) {
	db, err := sql.Open("sqlite", "file:"+strings.ReplaceAll(t.Name(), "/", "-")+"?mode=memory&cache=shared")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if _, err = db.Exec(`CREATE TABLE reading_annotation (
		owner_key TEXT NOT NULL, surface TEXT NOT NULL, record_id TEXT NOT NULL, marks_json TEXT NOT NULL,
		PRIMARY KEY (owner_key, surface, record_id)
	)`); err != nil {
		t.Fatal(err)
	}
	h := &Handlers{TranMySQL: &dorphdb.TranSQL{DB: db}}
	r := readingAnnotationRouter(h)
	for _, path := range []string{
		"/api/tran/reading-annotations",
		"/api/tran/reading-annotations?surface=timeline",
		"/api/tran/reading-annotations?record_id=7",
	} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		req.Header.Set("X-Test-Email", "alice@local")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusBadRequest {
			t.Fatalf("%s: %d %s", path, w.Code, w.Body.String())
		}
	}
}

func TestPublicHTMLBuildersDoNotReadAnnotations(t *testing.T) {
	checks := []struct{ file, fn string }{
		{"tran_timelines.go", "func buildTimelineHTML"},
		{"tran_research.go", "func buildResearchHTML"},
		{"tran_big_notes.go", "func buildBigNoteHTML"},
	}
	for _, check := range checks {
		b, err := os.ReadFile(check.file)
		if err != nil {
			t.Fatal(err)
		}
		src := string(b)
		start := strings.Index(src, check.fn)
		if start < 0 {
			t.Fatalf("missing %s", check.fn)
		}
		rest := src[start:]
		if next := strings.Index(rest[1:], "\nfunc "); next >= 0 {
			rest = rest[:next+1]
		}
		if strings.Contains(rest, "reading_annotation") {
			t.Fatalf("%s reads annotation storage", check.fn)
		}
	}
}
