package grill

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

const exampleTitle = "make this dorphAI a platform for agents, actually agent notebook"

const chattyReply = "Great! I'm Dorph AI, designed to help developers create and manage AI agents. If you have any requests or need assistance with setting up an agent notebook, feel free to let me know."

func TestQuestionCapFollowsTheTitle(t *testing.T) {
	if got := QuestionCap("buy milk"); got != 1 {
		t.Fatalf("short title cap = %d", got)
	}
	if got := QuestionCap(exampleTitle); got < 2 || got > MaxQuestions {
		t.Fatalf("example cap = %d", got)
	}
	long := strings.Repeat("roadmap ", 30) + ", and sharing, and migration"
	if got := QuestionCap(long); got != MaxQuestions {
		t.Fatalf("long title cap = %d", got)
	}
	if got := QuestionCap("buy milk"); got != QuestionCap("buy milk") {
		t.Fatal("cap is not stable")
	}
}

func TestQuestionCapIgnoresBodyLength(t *testing.T) {
	store := NewStore()
	body := strings.Repeat("existing paragraph. ", 80)
	view, err := store.Act(context.Background(), "ada", Input{
		Action: "start", Kind: KindNote, Title: "buy milk", Description: body,
	}, func(context.Context, string) (string, error) {
		return "What kind of milk?\nWho is it for?\nWhen do you need it?\n", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if view.Planned != 1 || !strings.Contains(strings.ToLower(view.Question), "milk") {
		t.Fatalf("view = %+v", view)
	}
}

func TestParseQuestionsDropsChatAndStaysOnTitle(t *testing.T) {
	raw := "Great! I'm Dorph AI.\nWhat is your favorite color?\nWhat should the agent notebook include?"
	got := ParseQuestions(raw, KindNote, exampleTitle, 3)
	if len(got) != 3 {
		t.Fatalf("questions = %#v", got)
	}
	if !strings.Contains(strings.ToLower(got[0]), "notebook") && !strings.Contains(strings.ToLower(got[0]), "agent") {
		t.Fatalf("first = %q", got[0])
	}
	for _, q := range got {
		if strings.Contains(q, "Great") || strings.Contains(strings.ToLower(q), "favorite color") {
			t.Fatalf("off topic %q in %#v", q, got)
		}
	}
}

func TestPromptsDoNotAskTheModelToAnswer(t *testing.T) {
	plan := PlanPrompt(KindNote, exampleTitle, "", 3)
	write := WritePrompt(Session{Kind: KindNote, Title: exampleTitle, Turns: []Turn{{Question: "Who is it for?", Answer: "Agents"}}})
	for _, p := range []string{plan, write} {
		if strings.Contains(p, "Answer the question") || strings.Contains(p, "I'm Dorph") {
			t.Fatalf("prompt invites a chat reply:\n%s", p)
		}
	}
	if !strings.Contains(write, "Agents") || !strings.Contains(write, exampleTitle) {
		t.Fatal("write prompt dropped the interview")
	}
	if !strings.Contains(plan, "Suggestion:") || !strings.Contains(plan, "Do not answer the question.") {
		t.Fatal(plan)
	}
}

func TestWritePromptIsPlainStructuredMarkdown(t *testing.T) {
	write := WritePrompt(Session{Kind: KindNote, Title: exampleTitle, Turns: []Turn{{Question: "Who is it for?", Answer: "Agents"}}})
	low := strings.ToLower(write)
	if !strings.Contains(write, "Output only the body.") {
		t.Fatalf("missing body-only rule:\n%s", write)
	}
	if !strings.Contains(low, "markdown") && !strings.Contains(low, "heading") && !strings.Contains(low, "bullet") {
		t.Fatalf("write prompt must ask for structured markdown:\n%s", write)
	}
	for _, banned := range []string{"#38bdf8", "#a78bfa", "#111827", "html-anything"} {
		if strings.Contains(low, strings.ToLower(banned)) {
			t.Fatalf("colour/skill leaked %q in:\n%s", banned, write)
		}
	}
	if !strings.Contains(low, "not a letter") && !strings.Contains(low, "do not write a letter") {
		t.Fatal("write prompt must forbid a letter")
	}
}

func TestQuestionCapCoversTitleParts(t *testing.T) {
	got := QuestionCap("Team offsite plan for 12 people in Hangzhou")
	if got < 3 || got > MaxQuestions {
		t.Fatalf("3-part title cap = %d", got)
	}
	if got := QuestionCap("buy milk"); got != 1 {
		t.Fatalf("short title cap = %d", got)
	}
}

const letterHTML = `<!DOCTYPE html>
<html>
<head>
<style>
h1, h2, h3 { color: cyan #38bdf8; }
</style>
</head>
<body>
<h1>Team Offsite Plan</h1>
<p>Dear Team,</p>
<p>We've selected West Lake.</p>
<p>Best regards,</p>
<p>[Your Name]</p>
</body>
</html>`

func TestSanitizeDropsLetterHTML(t *testing.T) {
	sess := Session{
		Kind:  KindNote,
		Title: "Team offsite plan for 12 people in Hangzhou",
		Turns: []Turn{{Question: "Where should it be?", Answer: "West Lake area"}},
	}
	got := SanitizeDraft(sess, letterHTML)
	low := strings.ToLower(got)
	if strings.Contains(low, "dear team") || strings.Contains(got, "[Your Name]") || strings.Contains(low, "<!doctype html") {
		t.Fatalf("letter leaked: %q", got)
	}
	if !strings.Contains(got, "West Lake area") {
		t.Fatalf("draft dropped the answer: %q", got)
	}
}

func TestStopPhraseIsTheWholeAnswer(t *testing.T) {
	if !IsStopPhrase("enough, write it now") || !IsStopPhrase("  DONE ") {
		t.Fatal("expected stop phrases")
	}
	if IsStopPhrase("enough detail about the API, please write the risks") {
		t.Fatal("a real answer was treated as a stop phrase")
	}
}

func TestSanitizeReplacesTheChattyScreenshot(t *testing.T) {
	sess := Session{
		Kind:  KindNote,
		Title: exampleTitle,
		Turns: []Turn{{Question: "Who is it for?", Answer: "People building agents"}},
	}
	got := SanitizeDraft(sess, chattyReply)
	if strings.Contains(got, "I'm Dorph") || strings.Contains(strings.ToLower(got), "feel free") {
		t.Fatalf("draft = %q", got)
	}
	if !strings.Contains(got, "People building agents") || !strings.Contains(got, exampleTitle) {
		t.Fatalf("draft = %q", got)
	}
}

func offsiteSess() Session {
	return Session{
		Kind:  KindNote,
		Title: "Team offsite plan for 12 people in Hangzhou",
		Turns: []Turn{
			{Question: "What should this note help someone do?", Answer: "Plan a 2-day offsite for 12 people in Hangzhou, budget 30k RMB."},
			{Question: "Which details are essential?", Answer: "West Lake area. Late November. Strategy workshop then hike and dinner."},
			{Question: "Who is it for?", Answer: "The team going to Hangzhou."},
		},
	}
}

func TestSanitizeStripsGrillDraftDocument(t *testing.T) {
	raw, err := os.ReadFile(filepath.Join("testdata", "grill-draft.html"))
	if err != nil {
		t.Fatal(err)
	}
	got := SanitizeDraft(offsiteSess(), string(raw))
	low := strings.ToLower(got)
	for _, banned := range []string{"<!doctype", "<html", "<head", "<body", "<style"} {
		if strings.Contains(low, banned) {
			t.Fatalf("wrapper leaked %q in:\n%s", banned, got)
		}
	}
}

func TestSanitizeDropsDollarRewriteOfRMB(t *testing.T) {
	raw, err := os.ReadFile(filepath.Join("testdata", "grill-draft.html"))
	if err != nil {
		t.Fatal(err)
	}
	got := SanitizeDraft(offsiteSess(), string(raw))
	if strings.Contains(got, "$30,000") || strings.Contains(got, "$5,000") {
		t.Fatalf("currency rewrite kept: %q", got)
	}
	if !strings.Contains(got, "RMB") && !strings.Contains(got, "30k") {
		t.Fatalf("facts dropped: %q", got)
	}
	if strings.Contains(got, "Tuesday") || strings.Contains(got, "12:00") {
		t.Fatalf("invented clock kept: %q", got)
	}
}

func TestWritePromptGroundsUnitsAndPlaces(t *testing.T) {
	write := WritePrompt(offsiteSess())
	low := strings.ToLower(write)
	if !strings.Contains(low, "units") && !strings.Contains(low, "currency") {
		t.Fatalf("write prompt must keep units/currency:\n%s", write)
	}
	if !strings.Contains(low, "do not invent") && !strings.Contains(low, "don't invent") {
		t.Fatalf("write prompt must forbid invented dates/places:\n%s", write)
	}
	if !strings.Contains(write, "30k RMB") {
		t.Fatal("write prompt dropped the answer")
	}
}

func TestSanitizeFlattensHexTable(t *testing.T) {
	raw, err := os.ReadFile(filepath.Join("testdata", "grill-hex-table.md"))
	if err != nil {
		t.Fatal(err)
	}
	got := SanitizeDraft(offsiteSess(), string(raw))
	if strings.Contains(got, "#111827") || strings.Contains(strings.ToUpper(got), "#E8E8EF") {
		t.Fatalf("hex cells kept: %q", got)
	}
	if !strings.Contains(got, "30k RMB") || !strings.Contains(got, "West Lake") {
		t.Fatalf("answers dropped: %q", got)
	}
}

func TestAppHTMLCardIsDarkWithAccentBorder(t *testing.T) {
	if !strings.Contains(AppHTML, "--card: #111827") {
		t.Fatal("missing #111827 card")
	}
	if !strings.Contains(AppHTML, "border: 1px solid var(--accent)") && !strings.Contains(AppHTML, "border:1px solid var(--accent)") {
		t.Fatal("question/draft card must use an accent border")
	}
	if strings.Contains(AppHTML, "background: #a78bfa") || strings.Contains(AppHTML, "background:#a78bfa") {
		t.Fatal("violet card fill")
	}
	if strings.Contains(AppHTML, ".q { margin: 0; color: var(--accent-3);") {
		t.Fatal("mint question text on the card")
	}
}

func TestSanitizeKeepsARealNote(t *testing.T) {
	sess := Session{Kind: KindNote, Title: "buy milk"}
	note := "Whole milk, two bottles.\n\nLeave it in the fridge."
	if got := SanitizeDraft(sess, "```\n"+note+"\n```"); got != note {
		t.Fatalf("got %q", got)
	}
}

func TestInterviewSkipFinishAndOwner(t *testing.T) {
	store := NewStore()
	var writes int
	complete := func(_ context.Context, prompt string) (string, error) {
		if strings.Contains(prompt, "Write the body") {
			writes++
			return chattyReply, nil
		}
		return "What should the agent notebook include?\nWho is the first user?\nWhat is out of scope?\n", nil
	}
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: exampleTitle}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if started.Phase != PhaseAsking || started.Planned < 2 || started.Question == "" {
		t.Fatalf("start = %+v", started)
	}
	if _, err := store.Act(context.Background(), "bea", Input{Action: "answer", ID: started.ID, Answer: "stolen"}, complete); !errors.Is(err, ErrNotFound) {
		t.Fatalf("bea err = %v", err)
	}
	skipped, err := store.Act(context.Background(), "ada", Input{Action: "skip", ID: started.ID}, complete)
	if err != nil || skipped.Draft != "" || writes != 0 {
		t.Fatalf("skip = %+v writes=%d err=%v", skipped, writes, err)
	}
	if _, err := store.Act(context.Background(), "ada", Input{Action: "answer", ID: started.ID, Answer: "People building agents"}, complete); err != nil {
		t.Fatal(err)
	}
	finished, err := store.Act(context.Background(), "ada", Input{Action: "answer", ID: started.ID, Answer: "enough, write it now"}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if finished.Phase != PhaseReview || strings.Contains(finished.Draft, "I'm Dorph") {
		t.Fatalf("finish = %+v", finished)
	}
	if !strings.Contains(finished.Draft, "People building agents") {
		t.Fatalf("draft dropped the answer: %q", finished.Draft)
	}
	if strings.Contains(finished.Draft, "enough, write it now") {
		t.Fatal("stop phrase was stored as a fact")
	}
	if _, err := store.Act(context.Background(), "bea", Input{Action: "finish", ID: started.ID}, complete); !errors.Is(err, ErrNotFound) {
		t.Fatalf("bea finish = %v", err)
	}
}

func TestSuggestiveTurnNamesTheTitle(t *testing.T) {
	store := NewStore()
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: "faceless vlog"}, func(context.Context, string) (string, error) {
		return "Suggestion: Shoot product close-ups and narrate off camera.\nQuestion: Which product should the faceless vlog sell first?", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	lowSug := strings.ToLower(started.Suggestion)
	if started.Suggestion == "" || strings.Contains(lowSug, "great") || strings.Contains(lowSug, "i'm dorph") || strings.Contains(lowSug, "hello") {
		t.Fatalf("suggestion = %q", started.Suggestion)
	}
	if !strings.Contains(strings.ToLower(started.Question), "vlog") || !strings.Contains(started.Question, "?") {
		t.Fatalf("question = %q", started.Question)
	}
	empty, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: "faceless vlog"}, func(context.Context, string) (string, error) {
		return "Question: What should the faceless vlog show?", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(strings.ToLower(empty.Suggestion), "faceless vlog") {
		t.Fatalf("fallback suggestion = %q", empty.Suggestion)
	}
	if strings.Contains(strings.ToLower(empty.Suggestion), "hello") || strings.Contains(strings.ToLower(empty.Suggestion), "i'm dorph") {
		t.Fatalf("fallback greeted: %q", empty.Suggestion)
	}
}

func TestAnswerAsksForTheNextTurnAndSkipDoesNot(t *testing.T) {
	store := NewStore()
	var calls int
	var prompts []string
	complete := func(_ context.Context, prompt string) (string, error) {
		calls++
		prompts = append(prompts, prompt)
		if strings.Contains(prompt, "Write the body") {
			return "A note.", nil
		}
		return "Suggestion: Keep the next beat concrete.\nQuestion: What should the agent notebook include?", nil
	}
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: exampleTitle}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if calls != 1 || started.Planned < 2 {
		t.Fatalf("start calls=%d planned=%d", calls, started.Planned)
	}
	skipped, err := store.Act(context.Background(), "ada", Input{Action: "skip", ID: started.ID}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if calls != 1 {
		t.Fatalf("skip called the model, calls=%d", calls)
	}
	if skipped.Phase != PhaseAsking || !strings.Contains(strings.ToLower(skipped.Question), "agent") && !strings.Contains(strings.ToLower(skipped.Suggestion), "agent") {
		t.Fatalf("skip view = %+v", skipped)
	}
	if len(skipped.Thread) != 1 || !skipped.Thread[0].Skipped || skipped.Thread[0].Question == "" {
		t.Fatalf("thread = %+v", skipped.Thread)
	}

	store2 := NewStore()
	calls = 0
	prompts = nil
	started, err = store2.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: exampleTitle}, complete)
	if err != nil {
		t.Fatal(err)
	}
	answered, err := store2.Act(context.Background(), "ada", Input{Action: "answer", ID: started.ID, Answer: "voiceover"}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if calls != 2 {
		t.Fatalf("answer calls=%d", calls)
	}
	if !strings.Contains(prompts[1], "voiceover") {
		t.Fatalf("next prompt missed the answer:\n%s", prompts[1])
	}
	if len(answered.Thread) != 1 || answered.Thread[0].Answer != "voiceover" || answered.Thread[0].Suggestion == "" {
		t.Fatalf("thread = %+v", answered.Thread)
	}
	if answered.Thread[0].Question == "" || answered.Suggestion == "" {
		t.Fatalf("second view dropped the first turn or the new suggestion: %+v", answered)
	}
}

func TestEnoughBeforeAnAnswerUsesTheSuggestion(t *testing.T) {
	store := NewStore()
	var calls int
	var write string
	complete := func(_ context.Context, prompt string) (string, error) {
		calls++
		if strings.Contains(prompt, "Write the body") {
			write = prompt
			return "Shoot product close-ups.\n\nNarrate off camera.", nil
		}
		return "Suggestion: Shoot product close-ups and narrate off camera.\nQuestion: Which product should the faceless vlog sell first?", nil
	}
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: "faceless vlog"}, complete)
	if err != nil {
		t.Fatal(err)
	}
	finished, err := store.Act(context.Background(), "ada", Input{Action: "finish", ID: started.ID}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if calls != 2 {
		t.Fatalf("calls = %d, want 2", calls)
	}
	if !strings.Contains(write, "Shoot product close-ups and narrate off camera.") {
		t.Fatalf("write prompt missed the suggestion:\n%s", write)
	}
	if finished.Phase != PhaseReview || strings.Contains(finished.Draft, "$30,000") {
		t.Fatalf("finish = %+v", finished)
	}
}

func TestAppHTMLRendersTheThread(t *testing.T) {
	if !strings.Contains(AppHTML, "data.thread") {
		t.Fatal("page does not render the thread")
	}
	if strings.Contains(AppHTML, `"Question " + data.asked`) {
		t.Fatal("page still paints only the question counter")
	}
	for _, label := range []string{"Skip", "Enough", "Next"} {
		if !strings.Contains(AppHTML, label) {
			t.Fatalf("missing %s", label)
		}
	}
	if !strings.Contains(AppHTML, "overflow: auto") {
		t.Fatal("thread does not scroll inside the page")
	}
}

func TestAppHTMLComposerFillsThePage(t *testing.T) {
	if !strings.Contains(AppHTML, "resize: none") {
		t.Fatal("answer box is still resizable")
	}
	if !strings.Contains(AppHTML, ".composer .row { margin-top: 16px; }") {
		t.Fatal("buttons are not spaced below the answer box")
	}
	if !strings.Contains(AppHTML, ".thread { flex: 1; min-height: 0; overflow: auto;") {
		t.Fatal("thread does not fill and scroll")
	}
	if strings.Contains(AppHTML, "radial-gradient") || strings.Contains(AppHTML, "#a78bfa") || strings.Contains(AppHTML, "#34d399") {
		t.Fatal("page still uses a second accent or a gradient")
	}
	if !strings.Contains(AppHTML, "function hidePageTitle") || !strings.Contains(AppHTML, "heading.hidden = true") {
		t.Fatal("SPA path does not hide the page heading")
	}
	if strings.Contains(AppHTML, "text-transform: uppercase") {
		t.Fatal("turn label is still uppercase")
	}
}

func TestEmptyAnswerDoesNotAdvance(t *testing.T) {
	store := NewStore()
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindTodo, Title: "buy milk"}, func(context.Context, string) (string, error) {
		return "What kind of milk?", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	_, err = store.Act(context.Background(), "ada", Input{Action: "answer", ID: started.ID, Answer: "  "}, nil)
	if !errors.Is(err, ErrAnswerRequired) {
		t.Fatalf("err = %v", err)
	}
	again, err := store.Act(context.Background(), "ada", Input{Action: "skip", ID: started.ID}, func(context.Context, string) (string, error) {
		return "- Buy milk", nil
	})
	if err != nil || again.Phase != PhaseReview || !strings.Contains(again.Draft, "milk") {
		t.Fatalf("after skip = %+v err=%v", again, err)
	}
}

func TestWriteFailureKeepsAnswers(t *testing.T) {
	store := NewStore()
	fail := errors.New("model down")
	calls := 0
	complete := func(_ context.Context, prompt string) (string, error) {
		if strings.Contains(prompt, "Write the body") {
			calls++
			if calls == 1 {
				return "", fail
			}
			return "A notebook for agents.", nil
		}
		return "What should the notebook include?", nil
	}
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: "agent notebook"}, complete)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.Act(context.Background(), "ada", Input{Action: "finish", ID: started.ID}, complete); !errors.Is(err, fail) {
		t.Fatalf("err = %v", err)
	}
	retried, err := store.Act(context.Background(), "ada", Input{Action: "finish", ID: started.ID}, complete)
	if err != nil || retried.Phase != PhaseReview || !strings.Contains(retried.Draft, "notebook") {
		t.Fatalf("retry = %+v err=%v", retried, err)
	}
}

func TestStartTimelineAndUnknownKind(t *testing.T) {
	store := NewStore()
	started, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindTimeline, Title: "shift log"}, func(context.Context, string) (string, error) {
		return "What happened on the shift log?", nil
	})
	if err != nil || started.Kind != KindTimeline || started.ID == "" {
		t.Fatalf("start = %+v err=%v", started, err)
	}
	_, err = store.Act(context.Background(), "ada", Input{Action: "start", Kind: "banana", Title: "nope"}, func(context.Context, string) (string, error) {
		t.Fatal("model called for unknown kind")
		return "", nil
	})
	if !errors.Is(err, ErrKind) {
		t.Fatalf("banana err = %v", err)
	}
}

func TestStartRequiresTitleAndDoesNotCallModel(t *testing.T) {
	called := false
	_, err := NewStore().Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: "  "}, func(context.Context, string) (string, error) {
		called = true
		return "", nil
	})
	if !errors.Is(err, ErrTitleRequired) || called {
		t.Fatalf("err=%v called=%v", err, called)
	}
}

func TestSessionCapDropsOldest(t *testing.T) {
	store := NewStore()
	var first string
	for i := 0; i < MaxPerOwner+1; i++ {
		view, err := store.Act(context.Background(), "ada", Input{Action: "start", Kind: KindNote, Title: "buy milk"}, func(context.Context, string) (string, error) {
			return "What kind of milk?", nil
		})
		if err != nil {
			t.Fatal(err)
		}
		if i == 0 {
			first = view.ID
		}
	}
	_, err := store.Act(context.Background(), "ada", Input{Action: "skip", ID: first}, nil)
	if !errors.Is(err, ErrNotFound) {
		t.Fatalf("oldest err = %v", err)
	}
}
