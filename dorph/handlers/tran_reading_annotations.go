package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func validReadingSurface(surface string) bool {
	switch surface {
	case "timeline", "story", "research", "case-task-html":
		return true
	default:
		return false
	}
}

func (h *Handlers) GetReadingAnnotations(c *gin.Context) {
	if h.TranMySQL == nil || h.TranMySQL.DB == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	surface := strings.TrimSpace(c.Query("surface"))
	recordID := strings.TrimSpace(c.Query("record_id"))
	if !validReadingSurface(surface) || recordID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "surface and record_id are required"})
		return
	}
	var raw string
	err := h.TranMySQL.DB.QueryRow(
		`SELECT marks_json FROM reading_annotation WHERE owner_key = ? AND surface = ? AND record_id = ?`,
		h.bigNoteOwnerKey(c), surface, recordID,
	).Scan(&raw)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusOK, gin.H{"marks": []any{}})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	var marks any
	if json.Unmarshal([]byte(raw), &marks) != nil {
		marks = []any{}
	}
	c.JSON(http.StatusOK, gin.H{"marks": marks})
}

func (h *Handlers) PutReadingAnnotations(c *gin.Context) {
	if h.TranMySQL == nil || h.TranMySQL.DB == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	var body struct {
		Surface  string          `json:"surface"`
		RecordID string          `json:"record_id"`
		Marks    json.RawMessage `json:"marks"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "surface and record_id are required"})
		return
	}
	surface := strings.TrimSpace(body.Surface)
	recordID := strings.TrimSpace(body.RecordID)
	if !validReadingSurface(surface) || recordID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "surface and record_id are required"})
		return
	}
	if len(body.Marks) == 0 {
		body.Marks = []byte("[]")
	}
	if len(body.Marks) > 200000 || !json.Valid(body.Marks) || body.Marks[0] != '[' {
		c.JSON(http.StatusBadRequest, gin.H{"error": "marks must be a JSON array"})
		return
	}
	owner := h.bigNoteOwnerKey(c)
	tx, err := h.TranMySQL.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	defer func() { _ = tx.Rollback() }()
	if _, err = tx.Exec(
		`DELETE FROM reading_annotation WHERE owner_key = ? AND surface = ? AND record_id = ?`,
		owner, surface, recordID,
	); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	if _, err = tx.Exec(
		`INSERT INTO reading_annotation (owner_key, surface, record_id, marks_json) VALUES (?, ?, ?, ?)`,
		owner, surface, recordID, string(body.Marks),
	); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"marks": json.RawMessage(body.Marks)})
}
