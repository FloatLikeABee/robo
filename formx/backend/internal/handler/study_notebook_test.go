package handler

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/formsx/backend/internal/config"
	"github.com/formsx/backend/internal/models"
	"github.com/formsx/backend/internal/mongo"
	"github.com/gin-gonic/gin"
	"github.com/robo/webresearch"
)

func dorphUserServer(t *testing.T, userID string) *httptest.Server {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer good-token" {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/api/auth/user":
			_, _ = fmt.Fprintf(w, `{"user":{"id":%q,"roles":["admin"]}}`, userID)
		case "/api/auth/permissions":
			_, _ = w.Write([]byte(`{"permissions":[]}`))
		default:
			http.NotFound(w, r)
		}
	}))
	t.Cleanup(srv.Close)
	return srv
}

func studyHandler(t *testing.T, userID string) (*gin.Engine, *Handler) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	dorph := dorphUserServer(t, userID)
	store := openTestStore(t)
	h := &Handler{
		Cfg:          &config.Config{UsersPanelBaseURL: dorph.URL},
		NotebookRepo: mongo.NewNotebookRepo(store),
		AI:           fakeDashScopeAI(t, "<p>rewritten</p>"),
	}
	r := gin.New()
	h.Register(r.Group(""))
	return r, h
}

func studyDo(r http.Handler, method, path, body string) *httptest.ResponseRecorder {
	var rd *bytes.Reader
	if body == "" {
		rd = bytes.NewReader(nil)
	} else {
		rd = bytes.NewReader([]byte(body))
	}
	req := httptest.NewRequest(method, path, rd)
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	req.Header.Set("Authorization", "Bearer good-token")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func TestStudyNotebooksRejectUnauthenticatedAndSpoofedHeader(t *testing.T) {
	r, _ := studyHandler(t, "alice")

	req := httptest.NewRequest(http.MethodGet, "/api/v1/study-notebooks", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("no bearer: got %d want 401 body %s", w.Code, w.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/study-notebooks", nil)
	req.Header.Set("X-User-ID", "alice")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("spoofed X-User-ID: got %d want 401 body %s", w.Code, w.Body.String())
	}
}

func TestStudyNotebookCRUDSearchPinAndIsolation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := openTestStore(t)
	repo := mongo.NewNotebookRepo(store)
	aliceD := dorphUserServer(t, "alice")
	bobD := dorphUserServer(t, "bob")
	ai := fakeDashScopeAI(t, "<p>rewritten</p>")
	aliceH := &Handler{Cfg: &config.Config{UsersPanelBaseURL: aliceD.URL}, NotebookRepo: repo, AI: ai}
	bobH := &Handler{Cfg: &config.Config{UsersPanelBaseURL: bobD.URL}, NotebookRepo: repo, AI: ai}
	aliceR := gin.New()
	aliceH.Register(aliceR.Group(""))
	bobR := gin.New()
	bobH.Register(bobR.Group(""))

	w := studyDo(aliceR, http.MethodGet, "/api/v1/study-notebooks", "")
	if w.Code != http.StatusOK {
		t.Fatalf("list: %d %s", w.Code, w.Body.String())
	}
	var listed struct {
		Notebooks []models.Notebook `json:"notebooks"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &listed); err != nil {
		t.Fatal(err)
	}
	if len(listed.Notebooks) != 1 || listed.Notebooks[0].Title != "My notebook" {
		t.Fatalf("expected default My notebook, got %+v", listed.Notebooks)
	}
	nbID := listed.Notebooks[0].ID

	w = studyDo(aliceR, http.MethodPost, "/api/v1/study-notebooks", `{"title":"Field notes"}`)
	if w.Code != http.StatusCreated {
		t.Fatalf("create notebook: %d %s", w.Code, w.Body.String())
	}
	var created models.Notebook
	if err := json.Unmarshal(w.Body.Bytes(), &created); err != nil {
		t.Fatal(err)
	}

	w = studyDo(aliceR, http.MethodPatch, "/api/v1/study-notebooks/"+created.ID, `{"title":"Site notes","pinned":true}`)
	if w.Code != http.StatusOK {
		t.Fatalf("rename: %d %s", w.Code, w.Body.String())
	}
	w = studyDo(aliceR, http.MethodGet, "/api/v1/study-notebooks", "")
	if err := json.Unmarshal(w.Body.Bytes(), &listed); err != nil {
		t.Fatal(err)
	}
	if listed.Notebooks[0].ID != created.ID || !listed.Notebooks[0].Pinned {
		t.Fatalf("pinned notebook should sort first, got %+v", listed.Notebooks)
	}

	w = studyDo(aliceR, http.MethodPost, "/api/v1/study-notebooks/"+nbID+"/notes", `{"title":"Pump leak","body":"<p>valve 4</p>"}`)
	if w.Code != http.StatusCreated {
		t.Fatalf("create note: %d %s", w.Code, w.Body.String())
	}
	var note models.Note
	if err := json.Unmarshal(w.Body.Bytes(), &note); err != nil {
		t.Fatal(err)
	}
	w = studyDo(aliceR, http.MethodPost, "/api/v1/study-notebooks/"+nbID+"/notes", `{"title":"Other","body":"<p>unrelated</p>"}`)
	if w.Code != http.StatusCreated {
		t.Fatalf("create note 2: %d %s", w.Code, w.Body.String())
	}

	w = studyDo(aliceR, http.MethodGet, "/api/v1/study-notebooks?q=valve", "")
	var search struct {
		Hits []models.Note `json:"hits"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &search); err != nil {
		t.Fatal(err)
	}
	if len(search.Hits) != 1 || search.Hits[0].ID != note.ID {
		t.Fatalf("search own notes: %+v", search.Hits)
	}

	w = studyDo(bobR, http.MethodGet, "/api/v1/study-notebooks?q=valve", "")
	if err := json.Unmarshal(w.Body.Bytes(), &search); err != nil {
		t.Fatal(err)
	}
	if len(search.Hits) != 0 {
		t.Fatalf("bob must not see alice hits: %+v", search.Hits)
	}

	w = studyDo(bobR, http.MethodGet, "/api/v1/study-notebooks/"+nbID, "")
	if w.Code != http.StatusNotFound {
		t.Fatalf("foreign notebook: %d %s", w.Code, w.Body.String())
	}
	if strings.Contains(w.Body.String(), "valve") || strings.Contains(w.Body.String(), note.Body) {
		t.Fatalf("foreign 404 leaked body: %s", w.Body.String())
	}

	w = studyDo(aliceR, http.MethodPatch, "/api/v1/study-notebooks/notes/"+note.ID, `{"pinned":true}`)
	if w.Code != http.StatusOK {
		t.Fatalf("pin note: %d %s", w.Code, w.Body.String())
	}
	// Recents: open the unpinned second note last via GET, then recents[0] should be that note? GET first note again.
	w = studyDo(aliceR, http.MethodGet, "/api/v1/study-notebooks/notes/"+note.ID, "")
	if w.Code != http.StatusOK {
		t.Fatalf("get note: %d %s", w.Code, w.Body.String())
	}
	w = studyDo(aliceR, http.MethodGet, "/api/v1/study-notebooks", "")
	var listed2 struct {
		Recents     []models.Note `json:"recents"`
		PinnedNotes []models.Note `json:"pinned_notes"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &listed2); err != nil {
		t.Fatal(err)
	}
	if len(listed2.Recents) == 0 || listed2.Recents[0].ID != note.ID {
		t.Fatalf("recents should lead with last opened, got %+v", listed2.Recents)
	}
	if len(listed2.PinnedNotes) != 1 || listed2.PinnedNotes[0].ID != note.ID {
		t.Fatalf("pinned notes: %+v", listed2.PinnedNotes)
	}

	w = studyDo(aliceR, http.MethodDelete, "/api/v1/study-notebooks/"+created.ID, "")
	if w.Code != http.StatusNoContent {
		t.Fatalf("delete: %d %s", w.Code, w.Body.String())
	}
	w = studyDo(aliceR, http.MethodGet, "/api/v1/study-notebooks/"+created.ID, "")
	if w.Code != http.StatusNotFound {
		t.Fatalf("deleted still visible: %d %s", w.Code, w.Body.String())
	}
}

func TestStudyNoteResearchPersistsSourcesWithoutMutatingBody(t *testing.T) {
	r, _ := studyHandler(t, "alice")
	gatherResearch = func(query string) (string, []webresearch.Source) {
		if query != "site pumps" {
			t.Fatalf("query %q", query)
		}
		return "pump notes", []webresearch.Source{{Title: "Wikipedia: Pump", Type: "wiki", URL: "https://en.wikipedia.org/wiki/Pump"}}
	}
	t.Cleanup(func() { gatherResearch = webresearch.Gather })

	w := studyDo(r, http.MethodGet, "/api/v1/study-notebooks", "")
	var listed struct {
		Notebooks []models.Notebook `json:"notebooks"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &listed); err != nil {
		t.Fatal(err)
	}
	nbID := listed.Notebooks[0].ID
	w = studyDo(r, http.MethodPost, "/api/v1/study-notebooks/"+nbID+"/notes", `{"title":"Pumps","body":"<p>keep me</p>"}`)
	var note models.Note
	if err := json.Unmarshal(w.Body.Bytes(), &note); err != nil {
		t.Fatal(err)
	}

	w = studyDo(r, http.MethodPost, "/api/v1/study-notebooks/notes/"+note.ID+"/research", `{"query":"site pumps"}`)
	if w.Code != http.StatusOK {
		t.Fatalf("research: %d %s", w.Code, w.Body.String())
	}
	var res struct {
		Findings string              `json:"findings"`
		Sources  []models.NoteSource `json:"sources"`
		NoteBody string              `json:"note_body"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
		t.Fatal(err)
	}
	if res.NoteBody != "<p>keep me</p>" {
		t.Fatalf("research mutated body: %s", res.NoteBody)
	}
	if len(res.Sources) != 1 || res.Sources[0].Title != "Wikipedia: Pump" || res.Sources[0].URL == "" {
		t.Fatalf("sources: %+v", res.Sources)
	}

	gatherResearch = func(string) (string, []webresearch.Source) {
		panic("should not gather on failed path")
	}
	w = studyDo(r, http.MethodPost, "/api/v1/study-notebooks/notes/"+note.ID+"/research", `{}`)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("empty query: %d %s", w.Code, w.Body.String())
	}
	w = studyDo(r, http.MethodGet, "/api/v1/study-notebooks/notes/"+note.ID, "")
	var after models.Note
	if err := json.Unmarshal(w.Body.Bytes(), &after); err != nil {
		t.Fatal(err)
	}
	if after.Body != "<p>keep me</p>" {
		t.Fatalf("failed research mutated body: %s", after.Body)
	}

	w = studyDo(r, http.MethodPost, "/api/v1/study-notebooks/notes/"+note.ID+"/assist", `{"action":"rewrite","prompt":"tighten"}`)
	if w.Code != http.StatusOK {
		t.Fatalf("assist: %d %s", w.Code, w.Body.String())
	}
	w = studyDo(r, http.MethodGet, "/api/v1/study-notebooks/notes/"+note.ID, "")
	if err := json.Unmarshal(w.Body.Bytes(), &after); err != nil {
		t.Fatal(err)
	}
	if after.Body != "<p>keep me</p>" {
		t.Fatalf("assist mutated body: %s", after.Body)
	}
}
