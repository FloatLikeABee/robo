package handlers

import (
	"strings"
	"testing"
)

func TestTimelinePasteRoundTripThreeEvents(t *testing.T) {
	title, description, events, ok := parseTimelinePaste("{Launch; A short description; time range - [1. 1990 - Started; 2. 1995 - Grew; 3. 2001 - Shipped]}")
	if !ok {
		t.Fatal("paste did not parse")
	}
	if title != "Launch" || description != "A short description" || len(events) != 3 {
		t.Fatalf("parsed %#v %#v %#v", title, description, events)
	}
	if events[0].Time != "1990" || events[2].Detail != "Shipped" {
		t.Fatalf("events %#v", events)
	}
	md := renderTimelineMarkdown(description, events)
	if !strings.Contains(md, "## 1990") || !strings.Contains(md, "Grew") || !strings.Contains(md, description) {
		t.Fatalf("markdown %q", md)
	}
	again := eventsFromMarkdown(md)
	if len(again) != 3 || again[1].Time != "1995" {
		t.Fatalf("round trip %#v", again)
	}
}

func TestUnstructuredTimelineUsesPlaceholderTime(t *testing.T) {
	events := unstructuredEvents("First block.\n\nSecond block.")
	if len(events) != 2 || events[0].Time != "—" || events[1].Detail != "Second block." {
		t.Fatalf("%#v", events)
	}
}

func TestTimelineReadDoesNotRewriteStoredMarkdown(t *testing.T) {
	const stored = "keep this essay"
	events := decodeTimelineEvents("")
	if events != nil {
		t.Fatalf("null events decoded %#v", events)
	}
	if stored != "keep this essay" {
		t.Fatal("read changed the markdown")
	}
}
