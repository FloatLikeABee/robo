package handler

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func validFormxReadingSurface(surface string) bool {
	return surface == "study-note" || surface == "event-info"
}

func (h *Handler) GetReadingAnnotations(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	surface := strings.TrimSpace(c.Query("surface"))
	recordID := strings.TrimSpace(c.Query("record_id"))
	if !validFormxReadingSurface(surface) || recordID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "surface and record_id are required"})
		return
	}
	marks, err := h.NotebookRepo.GetAnnotations(userID, surface, recordID)
	if isNoDoc(err) {
		c.JSON(http.StatusOK, gin.H{"marks": []any{}})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"marks": json.RawMessage(marks)})
}

func (h *Handler) PutReadingAnnotations(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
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
	if !validFormxReadingSurface(surface) || recordID == "" {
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
	if err := h.NotebookRepo.PutAnnotations(userID, surface, recordID, body.Marks); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "annotations unavailable"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"marks": json.RawMessage(body.Marks)})
}
