package handler

import (
	"errors"
	"net/http"
	"strings"

	"github.com/formsx/backend/internal/models"
	"github.com/formsx/backend/internal/mongo"
	"github.com/gin-gonic/gin"
)

const (
	studyMaxTitleLen = 200
	studyMaxBodyLen  = 200_000
)

func (h *Handler) requireNotebookUser(c *gin.Context) (string, bool) {
	id := authUserID(c)
	if id == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "authentication required"})
		return "", false
	}
	if h.NotebookRepo == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "notebooks unavailable"})
		return "", false
	}
	return id, true
}

func writeNotebookNotFound(c *gin.Context) {
	c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
}

func isNoDoc(err error) bool {
	return errors.Is(err, mongo.ErrNoDocuments)
}

type studyNotebookPatch struct {
	Title  *string `json:"title"`
	Pinned *bool   `json:"pinned"`
}

type studyNotePatch struct {
	Title  *string `json:"title"`
	Body   *string `json:"body"`
	Pinned *bool   `json:"pinned"`
}

type studyCreateNotebook struct {
	Title  string `json:"title"`
	Pinned bool   `json:"pinned"`
}

type studyCreateNote struct {
	Title string `json:"title"`
	Body  string `json:"body"`
}

func clipTitle(s string) string {
	s = strings.TrimSpace(s)
	if len(s) > studyMaxTitleLen {
		return s[:studyMaxTitleLen]
	}
	return s
}

func clipBody(s string) (string, error) {
	if len(s) > studyMaxBodyLen {
		return "", errors.New("body is too long")
	}
	return s, nil
}

// ListStudyNotebooks GET /study-notebooks — ensures a default notebook.
func (h *Handler) ListStudyNotebooks(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	if _, err := h.NotebookRepo.EnsureDefault(userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	notebooks, err := h.NotebookRepo.ListNotebooks(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	recents, err := h.NotebookRepo.Recents(userID, 20)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	pinnedNotes, err := h.NotebookRepo.PinnedNotes(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	out := gin.H{
		"notebooks":    notebooks,
		"recents":      recents,
		"pinned_notes": pinnedNotes,
	}
	if q := strings.TrimSpace(c.Query("q")); q != "" {
		hits, err := h.NotebookRepo.SearchNotes(userID, q)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		out["hits"] = hits
		out["q"] = q
	}
	c.JSON(http.StatusOK, out)
}

func (h *Handler) CreateStudyNotebook(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	var req studyCreateNotebook
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	title := clipTitle(req.Title)
	if title == "" {
		title = defaultNotebookTitle
	}
	nb := &models.Notebook{UserID: userID, Title: title, Pinned: req.Pinned}
	if err := h.NotebookRepo.InsertNotebook(nb); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, nb)
}

const defaultNotebookTitle = "My notebook"

func (h *Handler) GetStudyNotebook(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	nb, err := h.NotebookRepo.GetNotebook(userID, c.Param("id"))
	if isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, nb)
}

func (h *Handler) PatchStudyNotebook(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	nb, err := h.NotebookRepo.GetNotebook(userID, c.Param("id"))
	if isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	var req studyNotebookPatch
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Title != nil {
		title := clipTitle(*req.Title)
		if title == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "title is required"})
			return
		}
		nb.Title = title
	}
	if req.Pinned != nil {
		nb.Pinned = *req.Pinned
	}
	if err := h.NotebookRepo.SaveNotebook(nb); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, nb)
}

func (h *Handler) DeleteStudyNotebook(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	if err := h.NotebookRepo.DeleteNotebook(userID, c.Param("id")); isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) ListStudyNotes(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	if _, err := h.NotebookRepo.GetNotebook(userID, c.Param("id")); isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	notes, err := h.NotebookRepo.ListNotes(userID, c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"notes": notes})
}

func (h *Handler) CreateStudyNote(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	nb, err := h.NotebookRepo.GetNotebook(userID, c.Param("id"))
	if isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	var req studyCreateNote
	if err := c.ShouldBindJSON(&req); err != nil && c.Request.ContentLength > 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	body, err := clipBody(req.Body)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	title := clipTitle(req.Title)
	if title == "" {
		title = "Untitled"
	}
	n := &models.Note{UserID: userID, NotebookID: nb.ID, Title: title, Body: body}
	if err := h.NotebookRepo.InsertNote(n); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, n)
}

func (h *Handler) GetStudyNote(c *gin.Context) {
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
	_ = h.NotebookRepo.TouchOpened(n)
	c.JSON(http.StatusOK, n)
}

func (h *Handler) PatchStudyNote(c *gin.Context) {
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
	var req studyNotePatch
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Title != nil {
		title := clipTitle(*req.Title)
		if title == "" {
			title = "Untitled"
		}
		n.Title = title
	}
	if req.Body != nil {
		body, err := clipBody(*req.Body)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		n.Body = body
	}
	if req.Pinned != nil {
		n.Pinned = *req.Pinned
	}
	if err := h.NotebookRepo.SaveNote(n); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, n)
}

func (h *Handler) DeleteStudyNote(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	if err := h.NotebookRepo.DeleteNote(userID, c.Param("id")); isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) GetStudyNoteThread(c *gin.Context) {
	userID, ok := h.requireNotebookUser(c)
	if !ok {
		return
	}
	if _, err := h.NotebookRepo.GetNote(userID, c.Param("id")); isNoDoc(err) {
		writeNotebookNotFound(c)
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	th, err := h.NotebookRepo.GetThread(userID, c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, th)
}
