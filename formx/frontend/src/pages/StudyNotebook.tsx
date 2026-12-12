import { useCallback, useEffect, useRef, useState } from 'react';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import { getLocale, subscribeLocale, translate } from '../lib/locale';
import { api, type StudyNote, type StudyNotebook as Notebook, type StudyNoteSource } from '../lib/api';
import { appendHtml, replaceSelectedHtml } from '../lib/studyNoteHtml';
import { useConfirm } from '../context/ConfirmContext';
import { HtmlStickyWorkspace } from '../components/HtmlStickyWorkspace';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';
type Draft =
  | { kind: 'assist'; text: string }
  | { kind: 'research'; findings: string; sources: StudyNoteSource[] };

function draftHtml(d: Draft): string {
  if (d.kind === 'assist') return d.text.includes('<') ? d.text : `<p>${d.text}</p>`;
  const links = d.sources
    .filter((s) => s.url)
    .map((s) => `<li><a href="${s.url}" target="_blank" rel="noreferrer">${s.title || s.url}</a></li>`)
    .join('');
  const findings = d.findings ? `<pre>${d.findings.replace(/</g, '&lt;')}</pre>` : '';
  return `${findings}${links ? `<ul>${links}</ul>` : ''}`;
}

function snippet(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function StudyNotebook() {
  const [locale, setLocale] = useState(getLocale);
  useEffect(() => subscribeLocale(() => setLocale(getLocale())), []);
  const t = (key: string) => translate(locale, key);
  const { confirm } = useConfirm();

  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [hits, setHits] = useState<StudyNote[] | null>(null);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [notebookId, setNotebookId] = useState<string | null>(null);
  const [note, setNote] = useState<StudyNote | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [q, setQ] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [ask, setAsk] = useState('');
  const [researchQ, setResearchQ] = useState('');
  const [nbTitle, setNbTitle] = useState('');
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const nbTitleRef = useRef<HTMLInputElement | null>(null);
  const nbTitleFocused = useRef(false);
  const quillRef = useRef<Quill | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const applyingRef = useRef(false);
  const dirtyRef = useRef(false);
  const saveSeq = useRef(0);
  const titleRef = useRef(title);
  const bodyRef = useRef(body);
  titleRef.current = title;
  bodyRef.current = body;

  const refreshList = useCallback(async (search = '') => {
    const data = await api.studyNotebooks.list(search);
    setNotebooks(data.notebooks || []);
    setHits(search.trim() ? data.hits || [] : null);
    return data;
  }, []);

  const loadNotes = useCallback(async (nbId: string) => {
    const data = await api.studyNotebooks.listNotes(nbId);
    setNotes(data.notes || []);
    return data.notes || [];
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await refreshList('');
        if (cancelled) return;
        const first = data.notebooks[0];
        if (!first) return;
        setNotebookId(first.id);
        setNbTitle(first.title);
        await loadNotes(first.id);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadNotes, refreshList]);

  useEffect(() => {
    if (nbTitleFocused.current) return;
    const nb = notebooks.find((row) => row.id === notebookId);
    setNbTitle(nb?.title ?? '');
  }, [notebookId, notebooks]);

  useEffect(() => {
    if (!note) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    wrap.replaceChildren();
    const host = document.createElement('div');
    wrap.appendChild(host);
    const quill = new Quill(host, {
      theme: 'snow',
      placeholder: 'Write…',
      modules: {
        toolbar: [[{ header: [1, 2, 3, false] }], ['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link'], ['clean']],
      },
    });
    quillRef.current = quill;
    applyingRef.current = true;
    quill.root.innerHTML = bodyRef.current || '';
    applyingRef.current = false;
    quill.on('text-change', () => {
      if (applyingRef.current) return;
      dirtyRef.current = true;
      setBody(quill.root.innerHTML);
      setSaveStatus('saving');
    });
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="alertdialog"]')) return;
      event.preventDefault();
      event.stopPropagation();
      closeNote();
    };
    window.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      quill.off('text-change');
      quillRef.current = null;
      wrap.replaceChildren();
    };
  }, [note?.id]);

  useEffect(() => {
    if (!note || !dirtyRef.current) return;
    setSaveStatus('saving');
    const handle = window.setTimeout(() => {
      const seq = ++saveSeq.current;
      const snapshot = { title: titleRef.current, body: bodyRef.current };
      api.studyNotebooks
        .patchNote(note.id, snapshot)
        .then(() => {
          if (seq !== saveSeq.current) return;
          dirtyRef.current = false;
          setSaveStatus('saved');
          setNotes((rows) => rows.map((row) => (row.id === note.id ? { ...row, ...snapshot } : row)));
        })
        .catch(() => {
          if (seq !== saveSeq.current) return;
          setSaveStatus('error');
        });
    }, 800);
    return () => window.clearTimeout(handle);
  }, [note, title, body]);

  function closeNote() {
    setNote(null);
    setAiOpen(false);
    setDraft(null);
    setAsk('');
    setResearchQ('');
    setError(null);
  }

  async function selectNotebook(id: string) {
    if (notebookId && id !== notebookId) await saveNotebookTitle();
    nbTitleFocused.current = false;
    const nb = notebooks.find((row) => row.id === id);
    setNbTitle(nb?.title ?? '');
    setNotebookId(id);
    setError(null);
    await loadNotes(id);
  }

  async function openNote(id: string) {
    const full = await api.studyNotebooks.getNote(id);
    dirtyRef.current = false;
    setAiOpen(false);
    setDraft(null);
    setNote(full);
    setTitle(full.title);
    setBody(full.body || '');
    setSaveStatus('idle');
  }

  async function saveNotebookTitle() {
    if (!notebookId) return;
    const next = (nbTitleRef.current?.value ?? nbTitle).trim();
    const current = notebooks.find((row) => row.id === notebookId);
    if (!next) {
      setNbTitle(current?.title ?? '');
      return;
    }
    if (next === current?.title) return;
    try {
      const saved = await api.studyNotebooks.patch(notebookId, { title: next });
      setNotebooks((rows) => rows.map((row) => (row.id === saved.id ? saved : row)));
      setNbTitle(saved.title);
    } catch (e) {
      setError((e as Error).message);
      setNbTitle(current?.title ?? '');
    }
  }

  async function createNotebook() {
    const nb = await api.studyNotebooks.create({ title: t('newNotebook') });
    await refreshList();
    await selectNotebook(nb.id);
    setNbTitle(nb.title);
    window.setTimeout(() => nbTitleRef.current?.select(), 0);
  }

  async function removeNote(id = note?.id) {
    if (!id) return;
    const ok = await confirm({
      title: t('deleteNote'),
      message: t('deleteNoteConfirm'),
      confirmLabel: t('deleteNote'),
      cancelLabel: t('cancel'),
      danger: true,
    });
    if (!ok) return;
    if (note?.id === id) {
      dirtyRef.current = false;
      saveSeq.current += 1;
      closeNote();
    }
    try {
      await api.studyNotebooks.deleteNote(id);
      setNotes((rows) => rows.filter((row) => row.id !== id));
      setHits((rows) => (rows ? rows.filter((row) => row.id !== id) : rows));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function removeNotebook(id: string) {
    const ok = await confirm({
      title: t('deleteNotebook'),
      message: t('deleteNotebookConfirm'),
      confirmLabel: t('deleteNotebook'),
      cancelLabel: t('cancel'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.studyNotebooks.delete(id);
      if (note?.notebook_id === id) {
        dirtyRef.current = false;
        saveSeq.current += 1;
        closeNote();
      }
      const data = await refreshList(q);
      if (notebookId !== id) return;
      const next = (data.notebooks || [])[0];
      if (!next) {
        setNotebookId(null);
        setNotes([]);
        setNbTitle('');
        return;
      }
      setNotebookId(next.id);
      setNbTitle(next.title);
      await loadNotes(next.id);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function createNote() {
    if (!notebookId) return;
    const n = await api.studyNotebooks.createNote(notebookId, { title: t('untitledNote'), body: '' });
    await loadNotes(notebookId);
    await openNote(n.id);
  }

  function applyDraft(mode: 'insert' | 'replace') {
    if (!draft) return;
    const addition = draftHtml(draft);
    const selected = quillRef.current?.getSelection()?.length
      ? window.getSelection()?.toString() || ''
      : '';
    const next =
      mode === 'replace' ? replaceSelectedHtml(bodyRef.current, selected, addition) : appendHtml(bodyRef.current, addition);
    dirtyRef.current = true;
    setBody(next);
    const quill = quillRef.current;
    if (quill) {
      applyingRef.current = true;
      quill.root.innerHTML = next;
      applyingRef.current = false;
    }
    setDraft(null);
    setSaveStatus('saving');
  }

  async function runAssist() {
    if (!note) return;
    setAiBusy(true);
    setError(null);
    try {
      const out = await api.studyNotebooks.assist(note.id, { action: 'ask', prompt: ask });
      setDraft({ kind: 'assist', text: out.text });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAiBusy(false);
    }
  }

  async function runResearch() {
    if (!note) return;
    setAiBusy(true);
    setError(null);
    try {
      const out = await api.studyNotebooks.research(note.id, { query: researchQ || titleRef.current });
      setDraft({ kind: 'research', findings: out.findings, sources: out.sources || [] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAiBusy(false);
    }
  }

  const saveLabel =
    saveStatus === 'saving' ? t('saving') : saveStatus === 'error' ? t('saveFailed') : saveStatus === 'saved' ? t('saved') : '';

  const shownNotes = hits ?? notes;
  const row = (active: boolean) =>
    `w-full text-left px-2 py-1.5 rounded-md text-sm truncate ${
      active ? 'bg-[#65D6C4]/20 text-[#E5EDF5] border border-[#65D6C4]' : 'text-[#91A0B1] hover:bg-[#242D38] hover:text-[#E5EDF5] border border-transparent'
    }`;

  return (
    <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-2 md:gap-3 overflow-hidden">
      <aside className="md:w-64 shrink-0 flex flex-col gap-3 rounded-xl border border-[#34404D] bg-[#191F28] p-3 overflow-y-auto max-h-[40vh] md:max-h-none">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void refreshList(q);
          }}
          placeholder={t('searchNotes')}
          className="w-full rounded-lg border border-[#34404D] bg-[#11151B] px-3 py-1.5 text-sm text-[#E5EDF5]"
        />
        <div className="flex gap-2">
          <button type="button" onClick={() => void createNotebook()} className="flex-1 rounded-lg bg-[#65D6C4] text-[#11151B] text-xs font-medium px-2 py-1.5">
            {t('newNotebook')}
          </button>
          <button type="button" onClick={() => void createNote()} disabled={!notebookId} className="flex-1 rounded-lg bg-[#242D38] text-[#E5EDF5] text-xs font-medium px-2 py-1.5 disabled:opacity-40">
            {t('newNote')}
          </button>
        </div>
        <section>
          <h2 className="text-[11px] uppercase tracking-wide text-[#91A0B1] mb-1">{t('notebooks')}</h2>
          {notebooks.map((nb) => (
            <div key={nb.id} className="flex items-center gap-1">
              {notebookId === nb.id ? (
                <input
                  ref={nbTitleRef}
                  aria-label={t('renameNotebook')}
                  value={nbTitle}
                  onChange={(e) => setNbTitle(e.target.value)}
                  onFocus={() => {
                    nbTitleFocused.current = true;
                  }}
                  onBlur={() => {
                    nbTitleFocused.current = false;
                    void saveNotebookTitle();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void saveNotebookTitle();
                      e.currentTarget.blur();
                    }
                    if (e.key === 'Escape') {
                      setNbTitle(nb.title);
                      e.currentTarget.blur();
                    }
                  }}
                  className={row(true) + ' min-w-0 flex-1 bg-[#11151B] outline-none'}
                />
              ) : (
                <button type="button" className={row(false) + ' min-w-0 flex-1'} onClick={() => void selectNotebook(nb.id)}>
                  {nb.title}
                </button>
              )}
              <button
                type="button"
                aria-label={`${t('deleteNotebook')}: ${nb.title}`}
                title={t('deleteNotebook')}
                onClick={() => void removeNotebook(nb.id)}
                className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-md text-red-400 hover:bg-[#242D38]"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                </svg>
              </button>
            </div>
          ))}
        </section>
      </aside>

      <section className="flex-1 min-w-0 min-h-0 flex flex-col rounded-xl border border-[#34404D] bg-[#191F28] overflow-hidden p-3">
        <h2 className="text-[11px] uppercase tracking-wide text-[#91A0B1] mb-2">{hits ? t('searchNotes') : t('notes')}</h2>
        {error && !note ? <p className="text-xs text-red-400 mb-2">{error}</p> : null}
        {shownNotes.length === 0 ? (
          <p className="text-sm text-[#91A0B1]">{t('newNote')}</p>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 content-start">
            {shownNotes.map((n) => (
              <div
                key={n.id}
                className="relative text-left rounded-xl border border-[#34404D] bg-[#242D38] min-h-[88px] hover:border-[#65D6C4]"
              >
                <button type="button" className="w-full text-left px-3 py-3 pr-24" onClick={() => void openNote(n.id)}>
                  <span className="block text-sm font-medium text-[#E5EDF5]">{n.title || t('untitledNote')}</span>
                  {snippet(n.body) ? <span className="mt-1 block text-xs text-[#91A0B1] line-clamp-3">{snippet(n.body)}</span> : null}
                </button>
                <button
                  type="button"
                  aria-label={`${t('deleteNote')}: ${n.title || t('untitledNote')}`}
                  onClick={() => void removeNote(n.id)}
                  className="absolute top-2 right-2 rounded-md px-2 py-1 text-xs text-red-400 hover:bg-[#191F28]"
                >
                  {t('deleteNote')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {note ? (
        <div
          className="fixed inset-0 z-50 flex items-stretch justify-center p-2 sm:p-3 bg-slate-900/55 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeNote();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="study-note-title"
            className="flex-1 min-h-0 w-full flex flex-col rounded-2xl border border-[#34404D] bg-[#191F28] shadow-2xl overflow-hidden"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#34404D]">
              <input
                id="study-note-title"
                value={title}
                onChange={(e) => {
                  dirtyRef.current = true;
                  setTitle(e.target.value);
                  setSaveStatus('saving');
                }}
                className="flex-1 min-w-0 bg-transparent text-[#E5EDF5] font-medium text-sm outline-none"
                placeholder={t('untitledNote')}
              />
              <span className={`text-xs shrink-0 ${saveStatus === 'error' ? 'text-red-400' : 'text-[#91A0B1]'}`}>{saveLabel}</span>
              <button
                type="button"
                onClick={() => setWorkspaceOpen(true)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium bg-[#242D38] text-[#E5EDF5] border border-[#34404D]"
              >
                Open HTML workspace
              </button>
              <button
                type="button"
                onClick={() => setAiOpen((v) => !v)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium bg-[#242D38] text-[#E5EDF5] border border-[#34404D]"
              >
                {t('askAi')}
              </button>
              <button
                type="button"
                onClick={() => void removeNote()}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-400 hover:bg-[#242D38]"
              >
                {t('deleteNote')}
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={closeNote}
                aria-label={t('close')}
                className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg text-[#91A0B1] hover:text-[#E5EDF5]"
              >
                ✕
              </button>
            </div>
            {error ? <p className="px-3 py-1 text-xs text-red-400">{error}</p> : null}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              <div className="flex-1 min-h-0 overflow-hidden p-2 flex flex-col">
                <div className="study-quill study-quill--modal min-h-0 flex-1" ref={wrapRef} />
              </div>
              {aiOpen ? (
                <aside className="md:w-80 shrink-0 flex flex-col gap-3 border-t md:border-t-0 md:border-l border-[#34404D] p-3 overflow-y-auto max-h-[40vh] md:max-h-none">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-[#E5EDF5]">{t('askAi')}</h2>
                    <button type="button" onClick={() => setAiOpen(false)} className="text-xs text-[#91A0B1]">
                      {t('close')}
                    </button>
                  </div>
                  <textarea
                    value={ask}
                    onChange={(e) => setAsk(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-[#34404D] bg-[#11151B] px-2 py-1.5 text-sm text-[#E5EDF5]"
                    placeholder={t('askAi')}
                  />
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={() => void runAssist()}
                    className="rounded-lg bg-[#65D6C4] text-[#11151B] text-sm font-medium px-3 py-1.5 disabled:opacity-40"
                  >
                    {t('askAi')}
                  </button>
                  <input
                    value={researchQ}
                    onChange={(e) => setResearchQ(e.target.value)}
                    placeholder={t('research')}
                    className="w-full rounded-lg border border-[#34404D] bg-[#11151B] px-2 py-1.5 text-sm text-[#E5EDF5]"
                  />
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={() => void runResearch()}
                    className="rounded-lg bg-[#242D38] text-[#E5EDF5] text-sm px-3 py-1.5 border border-[#34404D] disabled:opacity-40"
                  >
                    {t('research')}
                  </button>
                  {draft ? (
                    <div className="flex flex-col gap-2 text-sm text-[#E5EDF5]">
                      {draft.kind === 'research' ? (
                        <>
                          <h3 className="text-[11px] uppercase tracking-wide text-[#91A0B1]">{t('findings')}</h3>
                          <pre className="whitespace-pre-wrap text-xs bg-[#11151B] rounded-lg p-2 border border-[#34404D]">{draft.findings}</pre>
                          <h3 className="text-[11px] uppercase tracking-wide text-[#91A0B1]">{t('sources')}</h3>
                          <ul className="text-xs list-disc pl-4">
                            {draft.sources.map((s) => (
                              <li key={s.url || s.title}>
                                {s.url ? (
                                  <a className="text-[#83B9FF] underline" href={s.url} target="_blank" rel="noreferrer">
                                    {s.title}
                                  </a>
                                ) : (
                                  s.title
                                )}
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : (
                        <>
                          <h3 className="text-[11px] uppercase tracking-wide text-[#91A0B1]">{t('interpretation')}</h3>
                          <div className="text-xs bg-[#11151B] rounded-lg p-2 border border-[#34404D] whitespace-pre-wrap">{draft.text}</div>
                        </>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => applyDraft('insert')} className="rounded-md bg-[#65D6C4] text-[#11151B] text-xs px-2 py-1">
                          {t('insertIntoNote')}
                        </button>
                        <button type="button" onClick={() => applyDraft('replace')} className="rounded-md bg-[#242D38] text-[#E5EDF5] text-xs px-2 py-1 border border-[#34404D]">
                          {t('replaceSelection')}
                        </button>
                        <button type="button" onClick={() => setDraft(null)} className="rounded-md text-xs px-2 py-1 text-[#91A0B1]">
                          {t('discard')}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </aside>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {note && workspaceOpen ? (
        <HtmlStickyWorkspace
          open={workspaceOpen}
          onClose={() => setWorkspaceOpen(false)}
          title={title || t('untitledNote')}
          html={body || '<p><br></p>'}
          surface="study-note"
          recordId={note.id}
        />
      ) : null}
    </div>
  );
}
