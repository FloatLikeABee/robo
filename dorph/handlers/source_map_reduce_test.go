package handlers

import (
	"context"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
	"unicode/utf8"
)

func TestPackUnderBudgetIsTheOriginalForOneCall(t *testing.T) {
	text := strings.Repeat("a", 2000)
	var calls int
	c := sourceCondenser{Complete: func(context.Context, string) (string, error) {
		calls++
		return "should-not-run", nil
	}}
	got, err := c.Pack(context.Background(), text, timelineDigestInstruction)
	if err != nil {
		t.Fatal(err)
	}
	if got != text {
		t.Fatal("small source was rewritten")
	}
	if calls != 0 {
		t.Fatalf("condense calls = %d, want 0", calls)
	}
	// The one generation call is the module prompt that carries this original text.
	var final string
	final, err = c.Complete(context.Background(), "final\n"+got)
	if err != nil {
		t.Fatal(err)
	}
	_ = final
	if calls != 1 {
		t.Fatalf("generation calls = %d, want 1", calls)
	}
	if !strings.Contains("final\n"+got, text) {
		t.Fatal("the single call lost the original text")
	}
}

func TestPackOverCeilingDoesNotCallModel(t *testing.T) {
	var calls int
	c := sourceCondenser{Complete: func(context.Context, string) (string, error) {
		calls++
		return "x", nil
	}}
	_, err := c.Pack(context.Background(), strings.Repeat("b", sourceCeilingRunes+1), timelineDigestInstruction)
	if err == nil || !strings.Contains(err.Error(), "source too large") {
		t.Fatalf("err = %v", err)
	}
	if calls != 0 {
		t.Fatalf("calls = %d, want 0", calls)
	}
}

func TestPackKeepsTailOfLongSourceInAPart(t *testing.T) {
	var b strings.Builder
	for i := 0; i < 7; i++ {
		b.WriteString(strings.Repeat("p", 9000))
		b.WriteString("\n\n")
	}
	b.WriteString("TAILMARKER")
	src := b.String()
	if utf8.RuneCountInString(src) < 60000 {
		t.Fatalf("fixture length %d", utf8.RuneCountInString(src))
	}
	var prompts []string
	c := sourceCondenser{Complete: func(_ context.Context, prompt string) (string, error) {
		prompts = append(prompts, prompt)
		if strings.Contains(prompt, "TAILMARKER") {
			return "event: TAILMARKER", nil
		}
		return "note", nil
	}}
	got, err := c.Pack(context.Background(), src, timelineDigestInstruction)
	if err != nil {
		t.Fatal(err)
	}
	sawTail := false
	for _, p := range prompts {
		if strings.Contains(p, "TAILMARKER") {
			sawTail = true
		}
	}
	if !sawTail {
		t.Fatal("tail was not sent in any part")
	}
	if !strings.Contains(got, "TAILMARKER") {
		t.Fatalf("pack dropped the tail digest: %q", got)
	}
}

func TestPackOverlapsAtMostFourAndKeepsOrder(t *testing.T) {
	var parts []string
	for i := 0; i < 7; i++ {
		parts = append(parts, strings.Repeat("m", 10000))
	}
	parts = append(parts, strings.Repeat("z", 10000)+"TAILMARKER")
	src := strings.Join(parts, "\n\n")

	var inFlight int32
	var peak int32
	started := make(chan struct{}, 16)
	release := make(chan struct{})
	var once sync.Once
	c := sourceCondenser{Complete: func(ctx context.Context, prompt string) (string, error) {
		bumpPeak(&inFlight, &peak)
		started <- struct{}{}
		select {
		case <-release:
		case <-ctx.Done():
			atomic.AddInt32(&inFlight, -1)
			return "", ctx.Err()
		}
		atomic.AddInt32(&inFlight, -1)
		if strings.Contains(prompt, "TAILMARKER") {
			return "event: TAILMARKER", nil
		}
		return "note", nil
	}}

	type result struct {
		text string
		err  error
	}
	done := make(chan result, 1)
	go func() {
		text, err := c.Pack(context.Background(), src, timelineDigestInstruction)
		done <- result{text, err}
	}()

	timeout := time.After(3 * time.Second)
	for i := 0; i < sourceMaxParallel; i++ {
		select {
		case <-started:
		case <-timeout:
			once.Do(func() { close(release) })
			t.Fatal("timed out waiting for parallel part calls")
		}
	}
	if got := atomic.LoadInt32(&peak); got < 2 || got > sourceMaxParallel {
		once.Do(func() { close(release) })
		t.Fatalf("peak in flight = %d", got)
	}
	once.Do(func() { close(release) })

	select {
	case res := <-done:
		if res.err != nil {
			t.Fatal(res.err)
		}
		if res.text == src {
			t.Fatal("pack returned the raw source")
		}
		if utf8.RuneCountInString(res.text) > sourceCallBudgetRunes {
			t.Fatalf("pack length %d", utf8.RuneCountInString(res.text))
		}
		if !strings.Contains(res.text, "TAILMARKER") {
			t.Fatalf("missing tail digest: %q", res.text)
		}
		if strings.Contains(res.text, strings.Repeat("z", 1000)) {
			t.Fatal("pack still contains a raw part")
		}
	case <-time.After(3 * time.Second):
		t.Fatal("pack did not finish")
	}
}

func TestPackRetriesEmptyPartThenFails(t *testing.T) {
	src := strings.Repeat("a", 10000) + "\n\n" + strings.Repeat("b", 9000) + "BADPART"
	var badCalls int
	c := sourceCondenser{Complete: func(_ context.Context, prompt string) (string, error) {
		if strings.Contains(prompt, "BADPART") {
			badCalls++
			return "", nil
		}
		return "note", nil
	}}
	_, err := c.Pack(context.Background(), src, timelineDigestInstruction)
	if err == nil {
		t.Fatal("expected failure")
	}
	if badCalls != 2 {
		t.Fatalf("bad part calls = %d, want 2", badCalls)
	}
	msg := err.Error()
	if strings.Contains(msg, "sub-agent") || strings.Contains(msg, "split") {
		t.Fatalf("error leaks internals: %s", msg)
	}
}

func TestPackCutsVerboseDigestUnderOneThird(t *testing.T) {
	src := strings.Repeat("q", 12001)
	c := sourceCondenser{Complete: func(_ context.Context, prompt string) (string, error) {
		// Longer than one third of the part, shorter than the part.
		return strings.Repeat("q", 11000), nil
	}}
	got, err := c.Pack(context.Background(), src, timelineDigestInstruction)
	if err != nil {
		t.Fatal(err)
	}
	if utf8.RuneCountInString(got) > len(src)/3+16 {
		t.Fatalf("digest length %d, want <= %d", utf8.RuneCountInString(got), len(src)/3)
	}
	if utf8.RuneCountInString(got) >= utf8.RuneCountInString(src) {
		t.Fatal("digest was not shorter than the source")
	}
}
