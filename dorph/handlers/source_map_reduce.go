package handlers

import (
	"context"
	"errors"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"unicode"
	"unicode/utf8"

	"idongivaflyinfa/ai"
)

const (
	sourceCallBudgetRunes = 12000
	sourceCeilingRunes    = 200000
	sourceMaxParallel     = 4
	sourceMaxLevels       = 4

	timelineDigestInstruction      = "List dated or ordered events from this source as short lines: date — event. Do not write the final timeline. Do not invent events."
	storyDigestInstruction         = "List the facts and beats in this idea as short bullets. Do not write the article. Do not invent facts."
	stickDigestInstruction         = "List facts for a case or task: title clues, dates, places, and actions. Short lines. Do not invent."
	genericDataDigestInstruction   = "List distinct fields, rows, and facts from this material. Short lines. Do not drop distinct keys you can see. Do not invent."
	researchFileDigestInstruction  = "List claims and the support visible in this source. Short lines. Do not write an essay. Do not invent."
	researchNotesDigestInstruction = "Compress these research notes into short findings. Keep uncertainty. Do not write the thesis."

	jsonRepairSuffix = "\n\nYour previous reply was not a JSON object. Reply with only one JSON object."
)

var (
	errSourceTooLarge     = errors.New("source too large")
	errSourceDigestFailed = errors.New("generation failed")
)

// sourceAIHook replaces module model calls in tests. Production leaves it nil.
var sourceAIHook func(ctx context.Context, prompt string) (string, error)

type sourceCondenser struct {
	Complete func(ctx context.Context, prompt string) (string, error)
}

func (h *Handlers) aiReady() bool {
	if sourceAIHook != nil {
		return true
	}
	return h != nil && h.aiService != nil
}

func (h *Handlers) moduleComplete(ctx context.Context, prompt string) (string, error) {
	if sourceAIHook != nil {
		return sourceAIHook(ctx, prompt)
	}
	if researchLLMHook != nil {
		return researchLLMHook(ctx, prompt)
	}
	if h == nil || h.aiService == nil {
		return "", errors.New("AI service not configured")
	}
	return h.aiService.ChatCompletionLong(ctx, []ai.DashScopeMessage{{Role: "user", Content: prompt}})
}

func (h *Handlers) packSource(ctx context.Context, text, instruction string) (string, error) {
	c := sourceCondenser{Complete: func(ctx context.Context, prompt string) (string, error) {
		return h.moduleComplete(ctx, prompt)
	}}
	return c.Pack(ctx, text, instruction)
}

// completeJSON calls the module model. When accept rejects the reply, it calls
// once more with the same prompt plus a short repair line, and does not send
// the rejected reply back.
func (h *Handlers) completeJSON(ctx context.Context, prompt string, accept func(string) bool) (string, error) {
	raw, err := h.moduleComplete(ctx, prompt)
	if err != nil {
		return "", err
	}
	if accept(raw) {
		return raw, nil
	}
	return h.moduleComplete(ctx, prompt+jsonRepairSuffix)
}

func (s sourceCondenser) Pack(ctx context.Context, text, instruction string) (string, error) {
	return s.pack(ctx, strings.TrimSpace(text), instruction, 0)
}

func (s sourceCondenser) pack(ctx context.Context, text, instruction string, level int) (string, error) {
	if err := ctx.Err(); err != nil {
		return "", err
	}
	if text == "" {
		return "", nil
	}
	n := utf8.RuneCountInString(text)
	if n <= sourceCallBudgetRunes {
		return text, nil
	}
	if level == 0 && n > sourceCeilingRunes {
		return "", errSourceTooLarge
	}
	if level >= sourceMaxLevels {
		return "", errSourceDigestFailed
	}
	if s.Complete == nil {
		return "", errors.New("AI service not configured")
	}
	parts := splitSourceParts(text, sourceCallBudgetRunes)
	if len(parts) == 0 {
		return "", errSourceDigestFailed
	}
	digests, err := s.condenseParts(ctx, parts, instruction)
	if err != nil {
		return "", err
	}
	joined := strings.TrimSpace(strings.Join(digests, "\n\n"))
	if utf8.RuneCountInString(joined) <= sourceCallBudgetRunes {
		return joined, nil
	}
	return s.pack(ctx, joined, instruction, level+1)
}

func (s sourceCondenser) condenseParts(ctx context.Context, parts []string, instruction string) ([]string, error) {
	out := make([]string, len(parts))
	var wg sync.WaitGroup
	sem := make(chan struct{}, sourceMaxParallel)
	var mu sync.Mutex
	var firstErr error
	setErr := func(err error) {
		if err == nil {
			return
		}
		mu.Lock()
		if firstErr == nil {
			firstErr = err
		}
		mu.Unlock()
	}
	for i, part := range parts {
		wg.Add(1)
		go func(i int, part string) {
			defer wg.Done()
			select {
			case sem <- struct{}{}:
			case <-ctx.Done():
				setErr(ctx.Err())
				return
			}
			defer func() { <-sem }()
			digest, err := s.condenseOne(ctx, part, instruction)
			if err != nil {
				setErr(err)
				return
			}
			mu.Lock()
			out[i] = digest
			mu.Unlock()
		}(i, part)
	}
	wg.Wait()
	return out, firstErr
}

func (s sourceCondenser) condenseOne(ctx context.Context, part, instruction string) (string, error) {
	partRunes := utf8.RuneCountInString(part)
	max := digestMaxRunes(partRunes)
	for attempt := 0; attempt < 2; attempt++ {
		if err := ctx.Err(); err != nil {
			return "", err
		}
		raw, err := s.Complete(ctx, digestPrompt(instruction, part, max))
		if err != nil {
			return "", err
		}
		if got, ok := acceptDigest(strings.TrimSpace(stripModelFences(raw)), partRunes, max); ok {
			return got, nil
		}
	}
	return "", errSourceDigestFailed
}

func digestPrompt(instruction, part string, max int) string {
	return strings.TrimSpace(instruction) + "\n\nWrite plain text of at most " + strconv.Itoa(max) + " characters. It must be shorter than the source. No JSON object.\n\nSource:\n" + part
}

func digestMaxRunes(partRunes int) int {
	if partRunes <= 1 {
		return 1
	}
	max := partRunes / 3
	if max < 400 {
		max = 400
	}
	if max >= partRunes {
		max = partRunes - 1
	}
	if max < 1 {
		return 1
	}
	return max
}

// acceptDigest enforces the length cap.
// ponytail: a reply longer than one third of the part is cut, so the tail of that reply can be dropped. Upgrade path: fail the part instead of cutting.
func acceptDigest(d string, partRunes, max int) (string, bool) {
	d = strings.TrimSpace(d)
	if d == "" {
		return "", false
	}
	if utf8.RuneCountInString(d) > max {
		d = cutDigest(d, max)
	}
	if d == "" || utf8.RuneCountInString(d) >= partRunes {
		return "", false
	}
	return d, true
}

func cutDigest(s string, max int) string {
	s = strings.TrimSpace(s)
	if max < 1 {
		return ""
	}
	if utf8.RuneCountInString(s) <= max {
		return s
	}
	cut := string([]rune(s)[:max])
	if i := strings.LastIndex(cut, "\n\n"); i > 0 {
		return strings.TrimSpace(cut[:i])
	}
	if i := strings.LastIndexAny(cut, ".!?"); i > 40 {
		return strings.TrimSpace(cut[:i+1])
	}
	return strings.TrimSpace(cut)
}

func splitSourceParts(text string, budget int) []string {
	text = strings.TrimSpace(text)
	if text == "" {
		return nil
	}
	if budget < 1 {
		budget = sourceCallBudgetRunes
	}
	if utf8.RuneCountInString(text) <= budget {
		return []string{text}
	}
	var atoms []string
	for _, para := range splitParagraphs(text) {
		if utf8.RuneCountInString(para) <= budget {
			atoms = append(atoms, para)
			continue
		}
		for _, sent := range splitSentences(para) {
			if utf8.RuneCountInString(sent) <= budget {
				atoms = append(atoms, sent)
				continue
			}
			atoms = append(atoms, splitRunes(sent, budget)...)
		}
	}
	return absorbShortTail(packWindows(atoms, budget), 400)
}

// absorbShortTail joins a tiny last window onto the previous one so a
// one-character remainder can still be condensed.
func absorbShortTail(parts []string, min int) []string {
	if len(parts) < 2 || min < 1 {
		return parts
	}
	last := parts[len(parts)-1]
	if utf8.RuneCountInString(last) >= min {
		return parts
	}
	parts[len(parts)-2] = parts[len(parts)-2] + "\n\n" + last
	return parts[:len(parts)-1]
}

func splitParagraphs(text string) []string {
	blocks := strings.Split(text, "\n\n")
	if len(blocks) > 1 {
		var out []string
		for _, b := range blocks {
			b = strings.TrimSpace(b)
			if b != "" {
				out = append(out, b)
			}
		}
		if len(out) > 0 {
			return out
		}
	}
	lines := strings.Split(text, "\n")
	var out []string
	var cur strings.Builder
	flush := func() {
		s := strings.TrimSpace(cur.String())
		cur.Reset()
		if s != "" {
			out = append(out, s)
		}
	}
	for _, line := range lines {
		if strings.HasPrefix(strings.TrimSpace(line), "#") && cur.Len() > 0 {
			flush()
		}
		cur.WriteString(line)
		cur.WriteByte('\n')
	}
	flush()
	if len(out) == 0 && strings.TrimSpace(text) != "" {
		return []string{strings.TrimSpace(text)}
	}
	return out
}

func splitSentences(p string) []string {
	var out []string
	var b strings.Builder
	r := []rune(p)
	for i, ch := range r {
		b.WriteRune(ch)
		if ch == '.' || ch == '!' || ch == '?' {
			if i+1 == len(r) || unicode.IsSpace(r[i+1]) {
				s := strings.TrimSpace(b.String())
				b.Reset()
				if s != "" {
					out = append(out, s)
				}
			}
		}
	}
	if tail := strings.TrimSpace(b.String()); tail != "" {
		out = append(out, tail)
	}
	if len(out) == 0 && strings.TrimSpace(p) != "" {
		return []string{strings.TrimSpace(p)}
	}
	return out
}

func splitRunes(s string, budget int) []string {
	r := []rune(s)
	var out []string
	for i := 0; i < len(r); i += budget {
		end := i + budget
		if end > len(r) {
			end = len(r)
		}
		piece := strings.TrimSpace(string(r[i:end]))
		if piece != "" {
			out = append(out, piece)
		}
	}
	return out
}

func packWindows(pieces []string, budget int) []string {
	var windows []string
	var b strings.Builder
	n := 0
	flush := func() {
		s := strings.TrimSpace(b.String())
		b.Reset()
		n = 0
		if s != "" {
			windows = append(windows, s)
		}
	}
	for _, p := range pieces {
		p = strings.TrimSpace(p)
		if p == "" {
			continue
		}
		pr := utf8.RuneCountInString(p)
		if n > 0 && n+2+pr > budget {
			flush()
		}
		if n > 0 {
			b.WriteString("\n\n")
			n += 2
		}
		b.WriteString(p)
		n += pr
	}
	flush()
	return windows
}

// inFlightPeak is a test helper so overlap tests can share the counter pattern.
func bumpPeak(cur *int32, peak *int32) int32 {
	n := atomic.AddInt32(cur, 1)
	for {
		old := atomic.LoadInt32(peak)
		if n <= old || atomic.CompareAndSwapInt32(peak, old, n) {
			return n
		}
	}
}
