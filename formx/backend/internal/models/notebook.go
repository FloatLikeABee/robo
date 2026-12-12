package models

import "time"

// Notebook is a personal Study Notebook owned by a Dorph user id.
type Notebook struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	Title     string    `json:"title"`
	Pinned    bool      `json:"pinned"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Note is an HTML document inside a notebook.
type Note struct {
	ID           string    `json:"id"`
	UserID       string    `json:"user_id"`
	NotebookID   string    `json:"notebook_id"`
	Title        string    `json:"title"`
	Body         string    `json:"body"`
	Pinned       bool      `json:"pinned"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
	LastOpenedAt time.Time `json:"last_opened_at"`
}

// NoteSource is a citable research hit (title + URL; no invented dates).
type NoteSource struct {
	Title string `json:"title"`
	Type  string `json:"type"`
	URL   string `json:"url,omitempty"`
}

// NoteThreadTurn is one assist or research turn. It is not the note body.
type NoteThreadTurn struct {
	ID        string       `json:"id"`
	Kind      string       `json:"kind"` // assist | research
	Action    string       `json:"action,omitempty"`
	Prompt    string       `json:"prompt,omitempty"`
	Text      string       `json:"text,omitempty"`
	Findings  string       `json:"findings,omitempty"`
	Sources   []NoteSource `json:"sources,omitempty"`
	CreatedAt time.Time    `json:"created_at"`
}

// NoteThread is the persisted AI conversation for one note.
type NoteThread struct {
	NoteID    string           `json:"note_id"`
	UserID    string           `json:"user_id"`
	Turns     []NoteThreadTurn `json:"turns"`
	UpdatedAt time.Time        `json:"updated_at"`
}
