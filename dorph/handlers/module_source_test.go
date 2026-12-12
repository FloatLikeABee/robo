package handlers

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

func TestBigNoteShortIdeaStaysInPrompt(t *testing.T) {
	idea := "Field guide: how agents use Dorph notes, kinds, sharing pool and safety"
	got := bigNoteGeneratePrompt(idea, "dark", "note", "", "")
	if !strings.Contains(got, idea) {
		t.Fatal("prompt dropped the idea")
	}
	low := strings.ToLower(got)
	if !strings.Contains(low, "do not invent") {
		t.Fatal("prompt must forbid invented features")
	}
	if !strings.Contains(low, "at least 3") && !strings.Contains(low, "three") {
		t.Fatal("prompt must require three sections")
	}
}

func TestBigNoteNineThousandIdeaIsNotRejected(t *testing.T) {
	idea := strings.Repeat("n", 9000)
	if utf8.RuneCountInString(idea) > sourceCeilingRunes {
		t.Fatal("idea over the ceiling was treated as rejected")
	}
	calls := 0
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		calls++
		if !strings.Contains(prompt, idea) {
			t.Fatal("fitting idea was replaced")
		}
		return `{"title":"Note","markdown":"## One\n\nA.\n\n## Two\n\nB.\n\n## Three\n\nC."}`, nil
	})
	if _, err := (&Handlers{}).generateBigNoteContent(context.Background(), idea, "dark", "note", "", "", ""); err != nil {
		t.Fatal(err)
	}
	if calls != 1 {
		t.Fatalf("calls = %d, want 1", calls)
	}
}

func TestBigNoteOversizedIdeaUsesShorterDigest(t *testing.T) {
	idea := strings.Repeat("zeta ", 4000)
	if utf8.RuneCountInString(idea) < 20000 {
		t.Fatalf("fixture %d", utf8.RuneCountInString(idea))
	}
	var final string
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		if strings.Contains(prompt, "You create DorphData Big Notes") {
			final = prompt
			return `{"title":"Note","markdown":"## One\n\nA.\n\n## Two\n\nB.\n\n## Three\n\nC."}`, nil
		}
		return "packed-beats", nil
	})
	out, err := (&Handlers{}).generateBigNoteContent(context.Background(), idea, "dark", "note", "", "", "")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(final, "packed-beats") {
		t.Fatal("final prompt missing the digest")
	}
	if strings.Contains(final, strings.Repeat("zeta ", 100)) {
		t.Fatal("final prompt still contains the full idea")
	}
	if strings.Contains(out.Markdown, strings.Repeat("zeta ", 100)) {
		t.Fatal("stored note pasted the raw idea")
	}
}

func TestStickNoteLongFileIsCondensed(t *testing.T) {
	fileText := strings.Repeat("a", 30000)
	var final string
	useSourceHook(t, func(_ context.Context, prompt string) (string, error) {
		if strings.Contains(prompt, "You create a DorphNotes") {
			final = prompt
			return `{"title":"Lot","markdown":"Walk the lot.","start_at":"","end_at":""}`, nil
		}
		return "fact", nil
	})
	w := postCaseTaskAIDraftFile(caseTaskAIDraftRouter(), "", "notes.txt", []byte(fileText))
	if w.Code != http.StatusOK {
		t.Fatalf("status %d body %s", w.Code, w.Body.String())
	}
	const mark = "Source material:\n"
	i := strings.LastIndex(final, mark)
	if i < 0 {
		t.Fatal("final prompt missing source")
	}
	src := final[i+len(mark):]
	if n := utf8.RuneCountInString(src); n > sourceCallBudgetRunes || n >= len(fileText) {
		t.Fatalf("final source length %d", n)
	}
}

func TestGenericDataHugeExcerptSkipsModel(t *testing.T) {
	excerpt := genericDataExcerptForAnalysis(map[string]interface{}{
		"source_type": "md",
		"detail": map[string]interface{}{
			"content_markdown": strings.Repeat("z", sourceCeilingRunes+1),
		},
	})
	calls := 0
	useSourceHook(t, func(context.Context, string) (string, error) {
		calls++
		return "no", nil
	})
	_, err := (&Handlers{}).packSource(context.Background(), excerpt, genericDataDigestInstruction)
	if err == nil || !strings.Contains(err.Error(), "source too large") {
		t.Fatalf("err = %v", err)
	}
	if calls != 0 {
		t.Fatalf("calls = %d", calls)
	}
}

func TestStoryBoardLongPromptSkipsCondenser(t *testing.T) {
	gin.SetMode(gin.TestMode)
	called := false
	useSourceHook(t, func(context.Context, string) (string, error) {
		called = true
		return "", nil
	})
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	body := `{"prompt":"` + strings.Repeat("s", storyAIMaxPromptRunes+1) + `"}`
	c.Request = httptest.NewRequest(http.MethodPost, "/api/tran/story-posts/ai-generate", strings.NewReader(body))
	c.Request.Header.Set("Content-Type", "application/json")
	(&Handlers{}).GenerateStoryPostAI(c)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("status %d body %s", w.Code, w.Body.String())
	}
	if !strings.Contains(w.Body.String(), "2000") {
		t.Fatalf("body %s", w.Body.String())
	}
	if called {
		t.Fatal("condenser or model was called")
	}
}
