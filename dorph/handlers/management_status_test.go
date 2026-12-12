package handlers

import (
	"strings"
	"testing"
)

func TestManagementStatusForPath(t *testing.T) {
	cases := []struct {
		path string
		want string
	}{
		{"/api/graph/search", "Searching Knowledge Library…"},
		{"/api/graph/search?limit=8", "Searching Knowledge Library…"},
		{"/api/knowledge/files", "Reading knowledge files…"},
		{"/api/tran/members", "Fetching workspace data…"},
		{"/api/sheetx/ai/web-search", "Running Dorph tools…"},
	}
	for _, tc := range cases {
		got := managementStatusForPath(tc.path)
		if got != tc.want {
			t.Errorf("%s: %q, want %q", tc.path, got, tc.want)
		}
		if strings.Contains(got, "/api/") {
			t.Errorf("status leaked a path: %q", got)
		}
	}
}
