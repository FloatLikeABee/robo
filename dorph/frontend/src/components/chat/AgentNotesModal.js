import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tranApi, tranEndpoints } from '../../api/tranClient';
import { agentNoteTone } from '../../lib/agentNotesBento';
import { onSheetKeyDown } from '../../lib/phoneSheet';
import './AgentNotesModal.css';

// ponytail: overlay chrome is copied from the AI tools drawer, with the dialog
// contract from onSheetKeyDown. Ceiling: Skills and AI tools keep their own
// dismiss paths. Upgrade: one shell if a fourth overlay needs this focus contract.

function noteTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString();
}

function noteStatus(row) {
  return row.completed ? 'Done' : 'Open';
}

function focusIfConnected(el) {
  if (el && el.isConnected && typeof el.focus === 'function') el.focus();
}

export default function AgentNotesModal({ onClose, restoreFocusRef, fallbackFocusRef }) {
  const [notes, setNotes] = useState([]);
  const [openNote, setOpenNote] = useState(null);
  const [notePage, setNotePage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const notebookRef = useRef(false);
  notebookRef.current = Boolean(openNote);
  const notebookElRef = useRef(null);
  const backRef = useRef(null);

  useEffect(() => {
    if (openNote) backRef.current?.focus();
  }, [openNote]);

  useEffect(() => {
    let live = true;
    tranApi
      .get(tranEndpoints.agentNotes)
      .then((res) => {
        if (!live) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        setNotes(rows);
      })
      .catch((err) => {
        if (!live) return;
        setError(err.response?.data?.error || err.message || 'Could not load notes');
        setNotes([]);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const restore = restoreFocusRef?.current;
    const fallback = fallbackFocusRef?.current;
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape' || event.key === 'Tab') event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        if (notebookRef.current) {
          setOpenNote(null);
          return;
        }
        onClose();
        return;
      }
      onSheetKeyDown(event, notebookElRef.current || panelRef.current, onClose);
    };
    window.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      if (restore && restore.isConnected) restore.focus();
      else focusIfConnected(fallback);
    };
  }, [onClose, restoreFocusRef, fallbackFocusRef]);

  const pageSize = typeof window !== 'undefined' && window.matchMedia('(max-width: 390px)').matches ? 4 : 8;
  const pages = Math.max(1, Math.ceil(notes.length / pageSize) || 1);
  const page = Math.min(notePage, pages - 1);
  const cards = notes.slice(page * pageSize, page * pageSize + pageSize);

  // The agent shell sets .chat-container to display:contents, so an in-tree
  // overlay becomes a grid item and gets clipped. Portal to body like a real overlay.
  return createPortal(
    <div
      className="hybrid-drawer-overlay agent-notes-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !openNote) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="hybrid-drawer agent-notes-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-notes-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="hybrid-drawer-head">
          <h2 id="agent-notes-title" className="hybrid-drawer-title">
            Agent notes
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="hybrid-drawer-close"
            onClick={onClose}
            aria-label="Close agent notes"
          >
            ✕
          </button>
        </div>
        <div className="hybrid-drawer-scroll">
          {error ? (
            <p className="agent-notes-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="agent-notes-layout">
            <div className="agent-notes-list">
              {loading ? <p className="agent-notes-empty">Loading notes…</p> : null}
              {!loading && !error && notes.length === 0 ? (
                <p className="agent-notes-empty">
                  Agents post notes for this sign-in with the Dorph note tool. Nothing from an agent is here yet.
                </p>
              ) : null}
              {cards.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  data-tone={agentNoteTone(row.id)}
                  className="agent-notes-row"
                  onClick={() => setOpenNote(row)}
                >
                  <span className="agent-notes-title">{row.title || '(Note)'}</span>
                  <span className="agent-notes-meta">
                    {noteTime(row.created_on)}
                    {noteTime(row.created_on) ? ' · ' : ''}
                    {noteStatus(row)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        {pages > 1 ? (
          <nav className="agent-notes-pager" aria-label="Agent notes pages">
            <button type="button" disabled={page === 0} onClick={() => setNotePage(page - 1)}>Previous</button>
            <span>{page + 1} / {pages}</span>
            <button type="button" disabled={page >= pages - 1} onClick={() => setNotePage(page + 1)}>Next</button>
          </nav>
        ) : null}
      </div>
      {openNote ? (
        <div
          className="agent-notes-notebook-layer"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpenNote(null);
          }}
        >
          <article
            ref={notebookElRef}
            className="agent-notes-notebook"
            role="dialog"
            aria-modal="true"
            aria-labelledby="agent-notes-notebook-title"
          >
            <div className="agent-notes-notebook-top">
              <button ref={backRef} type="button" className="agent-notes-back" onClick={() => setOpenNote(null)}>
                Back
              </button>
            </div>
            <h2 id="agent-notes-notebook-title">{openNote.title || '(Note)'}</h2>
            <p className="agent-notes-meta">
              {noteTime(openNote.created_on)}
              {noteTime(openNote.created_on) ? ' · ' : ''}
              {noteStatus(openNote)}
            </p>
            <div className="agent-notes-body">{openNote.body || ''}</div>
          </article>
        </div>
      ) : null}
    </div>,
    document.body
  );
}
