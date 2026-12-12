package handler

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/formsx/backend/internal/models"
	"github.com/gin-gonic/gin"
	"github.com/robo/dorphai"
	"github.com/robo/webresearch"
)

const studyAssistSystem = `You help an operator edit a personal study note.

Return ONLY the HTML (or short plain text) to insert into the note. No markdown fences, no preamble.
Honor the action: rewrite, expand, summarize, or answer the prompt.
Do not invent citations or dates. Keep the operator's wording when they already named something.`

var gatherResearch = webresearch.Gather

type studyAssistBody struct {
	Action string `json:"action"`
	Prompt string `json:"prompt"`
}

type studyResearchBody struct {
	Query string `json:"query"`
}

func (h *Handler) AssistStudyNote(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	n, err := h.NotebookRepo.GetNote(userID, c.Param("id"))
	if isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	var req studyAssistBody
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	action := strings.ToLower(strings.TrimSpace(req.Action))
	if action == "" {
		action = "ask"
	}
	prompt := strings.TrimSpace(req.Prompt)
	if h.AI == nil || !h.AI.Configured() {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "AI is not configured"})
		return
	}
	user := fmt.Sprintf("Action: %s\nPrompt: %s\n\nCurrent note title: %s\nCurrent note HTML:\n%s", action, prompt, n.Title, n.Body)
	reply, err := h.AI.ChatCompletion(c.Request.Context(), []dorphai.Message{
		{Role: "system", Content: studyAssistSystem},
		{Role: "user", Content: user},
	})
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "AI request failed: " + err.Error()})
		return
	}
	turn := models.NoteThreadTurn{Kind: "assist", Action: action, Prompt: prompt, Text: strings.TrimSpace(reply)}
	th, err := h.NotebookRepo.AppendTurn(userID, n.ID, turn)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	fresh, _ := h.NotebookRepo.GetNote(userID, n.ID)
	c.JSON(http.StatusOK, gin.H{
		"kind":      "assist",
		"action":    action,
		"text":      turn.Text,
		"thread":    th,
		"note":      fresh,
		"note_body": fresh.Body,
	})
}

func (h *Handler) ResearchStudyNote(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	n, err := h.NotebookRepo.GetNote(userID, c.Param("id"))
	if isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	var req studyResearchBody
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	query := strings.TrimSpace(req.Query)
	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "query is required"})
		return
	}
	findings, rawSources := gatherResearch(query)
	sources := make([]models.NoteSource, 0, len(rawSources))
	for _, s := range rawSources {
		sources = append(sources, models.NoteSource{Title: s.Title, Type: s.Type, URL: s.URL})
	}
	turn := models.NoteThreadTurn{
		Kind:     "research",
		Action:   "research",
		Prompt:   query,
		Findings: findings,
		Sources:  sources,
	}
	th, err := h.NotebookRepo.AppendTurn(userID, n.ID, turn)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	fresh, _ := h.NotebookRepo.GetNote(userID, n.ID)
	c.JSON(http.StatusOK, gin.H{
		"kind":      "research",
		"findings":  findings,
		"sources":   sources,
		"thread":    th,
		"note":      fresh,
		"note_body": fresh.Body,
	})
}
