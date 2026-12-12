package handlers

import (
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
	"unicode/utf8"

	dorphdb "idongivaflyinfa/db"

	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"
)

func useSourceHook(t *testing.T, hook func(context.Context, string) (string, error)) {
	t.Helper()
	prev := sourceAIHook
	sourceAIHook = hook
	t.Cleanup(func() { sourceAIHook = prev })
}

func TestModuleCompleteUsesHookWithoutCoordinator(t *testing.T) {
	var got string
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		got = prompt
		return "ok", nil
	})
	h := &Handlers{}
	out, err := h.moduleComplete(context.Background(), "hello-module")
	if err != nil || out != "ok" || got != "hello-module" {
		t.Fatalf("out=%q err=%v recorded=%q", out, err, got)
	}
}

func TestTimelineJSONRepairThenParse(t *testing.T) {
	n := 0
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		n++
		if n == 1 {
			return "ZZPROSEZZ not json", nil
		}
		if strings.Contains(prompt, "ZZPROSEZZ") {
			t.Fatal("retry resent the bad reply")
		}
		return `{"title":"Fixed","markdown":"## 1900\n\nStarted."}`, nil
	})
	out, _, err := (&Handlers{}).generateTimelineContent(context.Background(), "short paste about 1900", "")
	if err != nil {
		t.Fatal(err)
	}
	if out.Title != "Fixed" || out.Markdown == "" {
		t.Fatalf("parsed %#v", out)
	}
	if n != 2 {
		t.Fatalf("calls = %d, want 2", n)
	}
}

func TestTimelineJSONRepairBothProse(t *testing.T) {
	useSourceHook(t, func(context.Context, string) (string, error) {
		return "still prose", nil
	})
	_, _, err := (&Handlers{}).generateTimelineContent(context.Background(), "short paste", "")
	if err == nil || err.Error() != "AI did not return JSON for the timeline" {
		t.Fatalf("err = %v", err)
	}
}

func TestTimelineShortPasteOneCall(t *testing.T) {
	text := strings.Repeat("c", 2000)
	calls := 0
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		calls++
		if !strings.Contains(prompt, text) {
			t.Fatal("final call dropped the paste")
		}
		return `{"title":"T","markdown":"## 1\n\nEvent."}`, nil
	})
	if _, _, err := (&Handlers{}).generateTimelineContent(context.Background(), text, ""); err != nil {
		t.Fatal(err)
	}
	if calls != 1 {
		t.Fatalf("calls = %d, want 1", calls)
	}
}

func TestTimelineLongSourceCondensesBeforeFinal(t *testing.T) {
	var b strings.Builder
	for i := 0; i < 7; i++ {
		b.WriteString(strings.Repeat("p", 9000))
		b.WriteString("\n\n")
	}
	b.WriteString("TAILMARKER")
	src := b.String()
	sawTailPart := false
	finalSrc := ""
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		if strings.Contains(prompt, "You create DorphData Timelines") {
			const mark = "Source material:\n"
			i := strings.LastIndex(prompt, mark)
			if i >= 0 {
				finalSrc = prompt[i+len(mark):]
			}
			return `{"title":"T","markdown":"## 1\n\nEvent."}`, nil
		}
		if strings.Contains(prompt, "TAILMARKER") {
			sawTailPart = true
			return "event: TAILMARKER", nil
		}
		return "note", nil
	})
	if _, _, err := (&Handlers{}).generateTimelineContent(context.Background(), src, ""); err != nil {
		t.Fatal(err)
	}
	if !sawTailPart {
		t.Fatal("tail was not included in a part")
	}
	if utf8.RuneCountInString(finalSrc) > sourceCallBudgetRunes {
		t.Fatalf("final source length %d", utf8.RuneCountInString(finalSrc))
	}
	if !strings.Contains(finalSrc, "TAILMARKER") {
		t.Fatalf("final source missing tail digest: %q", finalSrc)
	}
	if strings.Contains(finalSrc, strings.Repeat("p", 5000)) {
		t.Fatal("final source still contains the raw part")
	}
}

func TestTimelineGenerateTimeoutAtLeastFourMinutes(t *testing.T) {
	if timelineGenerateTimeout < 4*time.Minute {
		t.Fatalf("timeout = %s", timelineGenerateTimeout)
	}
}

func TestCreateTimelineRejectsHugePaste(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db, err := sql.Open("sqlite", "file:timeline-ceiling-"+t.Name()+"?mode=memory&cache=shared")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	called := false
	useSourceHook(t, func(context.Context, string) (string, error) {
		called = true
		return "", nil
	})
	h := &Handlers{TranMySQL: &dorphdb.TranSQL{DB: db}}
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	body := `{"paste":"` + strings.Repeat("a", sourceCeilingRunes+1) + `"}`
	c.Request = httptest.NewRequest(http.MethodPost, "/api/tran/timelines", strings.NewReader(body))
	c.Request.Header.Set("Content-Type", "application/json")
	h.CreateTimeline(c)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("status %d body %s", w.Code, w.Body.String())
	}
	if !strings.Contains(w.Body.String(), "source too large") {
		t.Fatalf("body %s", w.Body.String())
	}
	if called {
		t.Fatal("model was called")
	}
}

func TestListTimelinesHidesDriverError(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db, err := sql.Open("sqlite", "file:timeline-list-err-"+t.Name()+"?mode=memory&cache=shared")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	h := &Handlers{TranMySQL: &dorphdb.TranSQL{DB: db}}
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest(http.MethodGet, "/api/tran/timelines", nil)
	h.ListTimelines(c)
	if w.Code != http.StatusInternalServerError {
		t.Fatalf("status %d body %s", w.Code, w.Body.String())
	}
	var body map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["error"] != "Could not load timelines" {
		t.Fatalf("error %q", body["error"])
	}
	if strings.Contains(w.Body.String(), "no such table") {
		t.Fatalf("driver text leaked: %s", w.Body.String())
	}
}

func TestPatchTimelineHidesDriverError(t *testing.T) {
	gin.SetMode(gin.TestMode)
	db, err := sql.Open("sqlite", "file:timeline-save-err-"+t.Name()+"?mode=memory&cache=shared")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	_, err = db.Exec(`CREATE TABLE timeline (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL,
		owner_key TEXT NOT NULL,
		title TEXT NOT NULL,
		source_summary TEXT NOT NULL,
		source_file_name TEXT NULL,
		source_url TEXT NULL,
		has_paste INTEGER NOT NULL DEFAULT 0,
		markdown_content TEXT NOT NULL,
		html_content TEXT NOT NULL,
		events_json TEXT NULL,
		published_slug TEXT NULL,
		published_path TEXT NULL,
		created_on TEXT DEFAULT CURRENT_TIMESTAMP,
		last_updated TEXT DEFAULT CURRENT_TIMESTAMP
	)`)
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`INSERT INTO timeline (id, user_id, owner_key, title, source_summary, markdown_content, html_content)
		VALUES (1, 1, 'tran:1', 'Demo', '', 'old', 'old')`)
	if err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`CREATE TRIGGER fail_timeline_save BEFORE UPDATE ON timeline
		BEGIN SELECT RAISE(ABORT, 'driver boom timeline'); END`)
	if err != nil {
		t.Fatal(err)
	}
	h := &Handlers{TranMySQL: &dorphdb.TranSQL{DB: db}}
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest(http.MethodPatch, "/api/tran/timelines/1", strings.NewReader(`{"markdown_content":"new"}`))
	c.Request.Header.Set("Content-Type", "application/json")
	c.Params = gin.Params{{Key: "id", Value: "1"}}
	h.PatchTimelineMarkdown(c)
	if w.Code != http.StatusInternalServerError {
		t.Fatalf("status %d body %s", w.Code, w.Body.String())
	}
	var body map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["error"] != "Could not save the timeline" {
		t.Fatalf("error %q body %s", body["error"], w.Body.String())
	}
	if strings.Contains(w.Body.String(), "driver boom") {
		t.Fatalf("driver text leaked: %s", w.Body.String())
	}
}
