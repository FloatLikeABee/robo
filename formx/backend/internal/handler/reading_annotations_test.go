package handler

import (
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/formsx/backend/internal/config"
	"github.com/formsx/backend/internal/mongo"
	"github.com/gin-gonic/gin"
)

func annotationEngine(t *testing.T, store *mongo.Store, userID string) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	dorph := dorphUserServer(t, userID)
	h := &Handler{
		Cfg:          &config.Config{UsersPanelBaseURL: dorph.URL},
		NotebookRepo: mongo.NewNotebookRepo(store),
	}
	r := gin.New()
	h.Register(r.Group(""))
	return r
}

func TestReadingAnnotationsArePrivateToTheUser(t *testing.T) {
	store := openTestStore(t)
	alice := annotationEngine(t, store, "alice")
	bob := annotationEngine(t, store, "bob")

	put := studyDo(alice, http.MethodPut, "/api/v1/reading-annotations", `{"surface":"study-note","record_id":"n1","marks":[{"id":"h1","line":2,"text":"alice"}]}`)
	if put.Code != http.StatusOK {
		t.Fatalf("put: %d %s", put.Code, put.Body.String())
	}

	bobGet := studyDo(bob, http.MethodGet, "/api/v1/reading-annotations?surface=study-note&record_id=n1", "")
	if bobGet.Code != http.StatusOK || !strings.Contains(bobGet.Body.String(), `"marks":[]`) {
		t.Fatalf("bob: %d %s", bobGet.Code, bobGet.Body.String())
	}
	aliceGet := studyDo(alice, http.MethodGet, "/api/v1/reading-annotations?surface=study-note&record_id=n1", "")
	if aliceGet.Code != http.StatusOK || !strings.Contains(aliceGet.Body.String(), "alice") {
		t.Fatalf("alice: %d %s", aliceGet.Code, aliceGet.Body.String())
	}

	eventPut := studyDo(alice, http.MethodPut, "/api/v1/reading-annotations", `{"surface":"event-info","record_id":"e1","marks":[{"id":"e"}]}`)
	if eventPut.Code != http.StatusOK {
		t.Fatalf("event put: %d %s", eventPut.Code, eventPut.Body.String())
	}
	bobEvent := studyDo(bob, http.MethodGet, "/api/v1/reading-annotations?surface=event-info&record_id=e1", "")
	if bobEvent.Code != http.StatusOK || !strings.Contains(bobEvent.Body.String(), `"marks":[]`) {
		t.Fatalf("bob event: %d %s", bobEvent.Code, bobEvent.Body.String())
	}
}

func TestReadingAnnotationsRejectMissingSurface(t *testing.T) {
	store := openTestStore(t)
	r := annotationEngine(t, store, "alice")
	w := studyDo(r, http.MethodGet, "/api/v1/reading-annotations?record_id=n1", "")
	if w.Code != http.StatusBadRequest {
		t.Fatalf("missing surface: %d %s", w.Code, w.Body.String())
	}
	req := httptest.NewRequest(http.MethodGet, "/api/v1/reading-annotations?surface=study-note&record_id=n1", nil)
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("no bearer: %d %s", rec.Code, rec.Body.String())
	}
}

func TestPublicEventPayloadDoesNotReadAnnotations(t *testing.T) {
	b, err := os.ReadFile("events_info.go")
	if err != nil {
		t.Fatal(err)
	}
	src := string(b)
	if strings.Contains(src, "reading_annotation") || strings.Contains(src, "ann:") {
		t.Fatal("public event source references annotation storage")
	}
}
