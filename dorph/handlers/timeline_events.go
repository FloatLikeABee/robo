package handlers

import (
	"encoding/json"
	"regexp"
	"strings"
)

type timelineEvent struct {
	Time   string `json:"time"`
	Detail string `json:"detail"`
}

var timelinePastePattern = regexp.MustCompile(`(?is)^\{\s*(.*?)\s*;\s*(.*?)\s*;\s*time range\s*-\s*\[(.*)\]\s*\}$`)
var timelinePasteItemPattern = regexp.MustCompile(`(?s)^\d+\.\s*(.*?)\s+-\s+(.*)$`)

func parseTimelinePaste(raw string) (title, description string, events []timelineEvent, ok bool) {
	match := timelinePastePattern.FindStringSubmatch(strings.TrimSpace(raw))
	if match == nil {
		return "", "", nil, false
	}
	parts := strings.Split(match[3], ";")
	events = make([]timelineEvent, 0, len(parts))
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		item := timelinePasteItemPattern.FindStringSubmatch(part)
		if item == nil {
			return "", "", nil, false
		}
		events = append(events, timelineEvent{Time: strings.TrimSpace(item[1]), Detail: strings.TrimSpace(item[2])})
	}
	if len(events) == 0 {
		return "", "", nil, false
	}
	return strings.TrimSpace(match[1]), strings.TrimSpace(match[2]), events, true
}

func unstructuredEvents(text string) []timelineEvent {
	chunks := strings.Split(strings.ReplaceAll(text, "\r\n", "\n"), "\n\n")
	out := make([]timelineEvent, 0, len(chunks))
	for _, chunk := range chunks {
		chunk = strings.TrimSpace(chunk)
		if chunk == "" {
			continue
		}
		out = append(out, timelineEvent{Time: "—", Detail: chunk})
	}
	return out
}

func eventsFromMarkdown(markdown string) []timelineEvent {
	lines := strings.Split(strings.ReplaceAll(markdown, "\r\n", "\n"), "\n")
	var events []timelineEvent
	var time string
	var detail strings.Builder
	seenHeading := false
	flush := func() {
		if !seenHeading {
			detail.Reset()
			return
		}
		t := strings.TrimSpace(time)
		if t == "" {
			t = "—"
		}
		if t == "—" && strings.TrimSpace(detail.String()) == "" {
			detail.Reset()
			return
		}
		events = append(events, timelineEvent{Time: t, Detail: strings.TrimSpace(detail.String())})
		detail.Reset()
	}
	for _, line := range lines {
		if strings.HasPrefix(line, "## ") {
			flush()
			seenHeading = true
			time = strings.TrimSpace(strings.TrimPrefix(line, "## "))
			continue
		}
		if detail.Len() > 0 {
			detail.WriteByte('\n')
		}
		detail.WriteString(line)
	}
	flush()
	if len(events) == 0 {
		return unstructuredEvents(markdown)
	}
	return events
}

func renderTimelineMarkdown(description string, events []timelineEvent) string {
	var b strings.Builder
	if strings.TrimSpace(description) != "" {
		b.WriteString(strings.TrimSpace(description))
		b.WriteString("\n\n")
	}
	for i, event := range events {
		if i > 0 {
			b.WriteString("\n\n")
		}
		t := strings.TrimSpace(event.Time)
		if t == "" {
			t = "—"
		}
		b.WriteString("## ")
		b.WriteString(t)
		b.WriteString("\n\n")
		b.WriteString(strings.TrimSpace(event.Detail))
	}
	return strings.TrimSpace(b.String())
}

func encodeTimelineEvents(events []timelineEvent) string {
	if len(events) == 0 {
		return ""
	}
	raw, err := json.Marshal(events)
	if err != nil {
		return ""
	}
	return string(raw)
}

func decodeTimelineEvents(raw string) []timelineEvent {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	var events []timelineEvent
	if err := json.Unmarshal([]byte(raw), &events); err != nil {
		return nil
	}
	return events
}
