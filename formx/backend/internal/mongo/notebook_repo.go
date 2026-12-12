package mongo

import (
	"encoding/json"
	"sort"
	"strings"
	"time"

	"github.com/dgraph-io/badger/v4"
	"github.com/formsx/backend/internal/models"
)

const (
	notebookKeyPrefix = "nb:"
	noteKeyPrefix     = "note:"
	threadKeyPrefix   = "nbthread:"
	defaultNotebook   = "My notebook"
)

type NotebookRepo struct {
	store *Store
}

func NewNotebookRepo(store *Store) *NotebookRepo {
	return &NotebookRepo{store: store}
}

func notebookKey(userID, id string) []byte {
	return []byte(notebookKeyPrefix + userID + ":" + id)
}

func noteKey(userID, id string) []byte {
	return []byte(noteKeyPrefix + userID + ":" + id)
}

func threadKey(userID, noteID string) []byte {
	return []byte(threadKeyPrefix + userID + ":" + noteID)
}

func (r *NotebookRepo) EnsureDefault(userID string) (*models.Notebook, error) {
	list, err := r.ListNotebooks(userID)
	if err != nil {
		return nil, err
	}
	if len(list) > 0 {
		return &list[0], nil
	}
	nb := &models.Notebook{UserID: userID, Title: defaultNotebook}
	if err := r.InsertNotebook(nb); err != nil {
		return nil, err
	}
	return nb, nil
}

func (r *NotebookRepo) InsertNotebook(nb *models.Notebook) error {
	if nb.ID == "" {
		nb.ID = newID()
	}
	now := time.Now().UTC()
	if nb.CreatedAt.IsZero() {
		nb.CreatedAt = now
	}
	nb.UpdatedAt = now
	return r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, notebookKey(nb.UserID, nb.ID), nb)
	})
}

func (r *NotebookRepo) GetNotebook(userID, id string) (*models.Notebook, error) {
	var out models.Notebook
	err := r.store.db.View(func(txn *badger.Txn) error {
		return getJSON(txn, notebookKey(userID, id), &out)
	})
	if err != nil {
		return nil, err
	}
	if out.UserID != userID {
		return nil, ErrNoDocuments
	}
	return &out, nil
}

func (r *NotebookRepo) SaveNotebook(nb *models.Notebook) error {
	nb.UpdatedAt = time.Now().UTC()
	return r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, notebookKey(nb.UserID, nb.ID), nb)
	})
}

func (r *NotebookRepo) DeleteNotebook(userID, id string) error {
	if _, err := r.GetNotebook(userID, id); err != nil {
		return err
	}
	notes, err := r.ListNotes(userID, id)
	if err != nil {
		return err
	}
	return r.store.db.Update(func(txn *badger.Txn) error {
		for i := range notes {
			if err := txn.Delete(noteKey(userID, notes[i].ID)); err != nil {
				return err
			}
			if err := txn.Delete(threadKey(userID, notes[i].ID)); err != nil && err != badger.ErrKeyNotFound {
				return err
			}
		}
		return txn.Delete(notebookKey(userID, id))
	})
}

func (r *NotebookRepo) ListNotebooks(userID string) ([]models.Notebook, error) {
	var out []models.Notebook
	err := scanPrefix(r.store.db, []byte(notebookKeyPrefix+userID+":"), func(_, val []byte) error {
		var nb models.Notebook
		if err := json.Unmarshal(val, &nb); err != nil {
			return err
		}
		if nb.UserID != userID {
			return nil
		}
		out = append(out, nb)
		return nil
	})
	if err != nil {
		return nil, err
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Pinned != out[j].Pinned {
			return out[i].Pinned
		}
		return out[i].UpdatedAt.After(out[j].UpdatedAt)
	})
	return out, nil
}

func (r *NotebookRepo) InsertNote(n *models.Note) error {
	if n.ID == "" {
		n.ID = newID()
	}
	now := time.Now().UTC()
	if n.CreatedAt.IsZero() {
		n.CreatedAt = now
	}
	n.UpdatedAt = now
	if n.LastOpenedAt.IsZero() {
		n.LastOpenedAt = now
	}
	return r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, noteKey(n.UserID, n.ID), n)
	})
}

func (r *NotebookRepo) GetNote(userID, id string) (*models.Note, error) {
	var out models.Note
	err := r.store.db.View(func(txn *badger.Txn) error {
		return getJSON(txn, noteKey(userID, id), &out)
	})
	if err != nil {
		return nil, err
	}
	if out.UserID != userID {
		return nil, ErrNoDocuments
	}
	return &out, nil
}

func (r *NotebookRepo) SaveNote(n *models.Note) error {
	n.UpdatedAt = time.Now().UTC()
	return r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, noteKey(n.UserID, n.ID), n)
	})
}

func (r *NotebookRepo) TouchOpened(n *models.Note) error {
	n.LastOpenedAt = time.Now().UTC()
	return r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, noteKey(n.UserID, n.ID), n)
	})
}

func (r *NotebookRepo) DeleteNote(userID, id string) error {
	if _, err := r.GetNote(userID, id); err != nil {
		return err
	}
	return r.store.db.Update(func(txn *badger.Txn) error {
		if err := txn.Delete(noteKey(userID, id)); err != nil {
			return err
		}
		if err := txn.Delete(threadKey(userID, id)); err != nil && err != badger.ErrKeyNotFound {
			return err
		}
		return nil
	})
}

func (r *NotebookRepo) ListNotes(userID, notebookID string) ([]models.Note, error) {
	var out []models.Note
	err := scanPrefix(r.store.db, []byte(noteKeyPrefix+userID+":"), func(_, val []byte) error {
		var n models.Note
		if err := json.Unmarshal(val, &n); err != nil {
			return err
		}
		if n.UserID != userID {
			return nil
		}
		if notebookID != "" && n.NotebookID != notebookID {
			return nil
		}
		out = append(out, n)
		return nil
	})
	if err != nil {
		return nil, err
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Pinned != out[j].Pinned {
			return out[i].Pinned
		}
		return out[i].UpdatedAt.After(out[j].UpdatedAt)
	})
	return out, nil
}

func (r *NotebookRepo) Recents(userID string, limit int) ([]models.Note, error) {
	notes, err := r.ListNotes(userID, "")
	if err != nil {
		return nil, err
	}
	sort.SliceStable(notes, func(i, j int) bool {
		return notes[i].LastOpenedAt.After(notes[j].LastOpenedAt)
	})
	if limit > 0 && len(notes) > limit {
		notes = notes[:limit]
	}
	return notes, nil
}

func (r *NotebookRepo) PinnedNotes(userID string) ([]models.Note, error) {
	notes, err := r.ListNotes(userID, "")
	if err != nil {
		return nil, err
	}
	var out []models.Note
	for i := range notes {
		if notes[i].Pinned {
			out = append(out, notes[i])
		}
	}
	return out, nil
}

func (r *NotebookRepo) SearchNotes(userID, q string) ([]models.Note, error) {
	q = strings.TrimSpace(q)
	notes, err := r.ListNotes(userID, "")
	if err != nil {
		return nil, err
	}
	if q == "" {
		return notes, nil
	}
	var out []models.Note
	for i := range notes {
		if containsFold(notes[i].Title, q) || containsFold(notes[i].Body, q) {
			out = append(out, notes[i])
		}
	}
	return out, nil
}

func (r *NotebookRepo) GetThread(userID, noteID string) (*models.NoteThread, error) {
	var out models.NoteThread
	err := r.store.db.View(func(txn *badger.Txn) error {
		return getJSON(txn, threadKey(userID, noteID), &out)
	})
	if err == ErrNoDocuments {
		return &models.NoteThread{NoteID: noteID, UserID: userID, Turns: []models.NoteThreadTurn{}}, nil
	}
	if err != nil {
		return nil, err
	}
	if out.Turns == nil {
		out.Turns = []models.NoteThreadTurn{}
	}
	return &out, nil
}

func (r *NotebookRepo) AppendTurn(userID, noteID string, turn models.NoteThreadTurn) (*models.NoteThread, error) {
	th, err := r.GetThread(userID, noteID)
	if err != nil {
		return nil, err
	}
	if turn.ID == "" {
		turn.ID = newID()
	}
	if turn.CreatedAt.IsZero() {
		turn.CreatedAt = time.Now().UTC()
	}
	th.NoteID = noteID
	th.UserID = userID
	th.Turns = append(th.Turns, turn)
	th.UpdatedAt = time.Now().UTC()
	err = r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, threadKey(userID, noteID), th)
	})
	if err != nil {
		return nil, err
	}
	return th, nil
}

func annotationKey(userID, surface, recordID string) []byte {
	return []byte("ann:" + userID + ":" + surface + ":" + recordID)
}

type annotationDoc struct {
	Marks json.RawMessage `json:"marks"`
}

func (r *NotebookRepo) GetAnnotations(userID, surface, recordID string) (json.RawMessage, error) {
	var doc annotationDoc
	err := r.store.db.View(func(txn *badger.Txn) error {
		return getJSON(txn, annotationKey(userID, surface, recordID), &doc)
	})
	if err != nil {
		return nil, err
	}
	if len(doc.Marks) == 0 {
		return []byte("[]"), nil
	}
	return doc.Marks, nil
}

func (r *NotebookRepo) PutAnnotations(userID, surface, recordID string, marks json.RawMessage) error {
	if len(marks) == 0 {
		marks = []byte("[]")
	}
	return r.store.db.Update(func(txn *badger.Txn) error {
		return putJSON(txn, annotationKey(userID, surface, recordID), annotationDoc{Marks: marks})
	})
}
