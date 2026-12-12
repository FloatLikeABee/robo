import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { darkPreviewIframeClass, withDarkPreviewSrcDoc } from '../lib/darkPreviewSrcDoc';
import {
  PALETTE,
  acceptAnnotationMessage,
  createSticky,
  deleteMark,
  migrateLineCommentsToStickies,
  stickyPlacementIndex,
  type Mark,
} from '../lib/readingAnnotations';

export function HtmlStickyWorkspace({
  open,
  onClose,
  title,
  html,
  surface,
  recordId,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  html: string;
  surface: string;
  recordId: string;
}) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [stickyColor, setStickyColor] = useState('amber');
  const [focusId, setFocusId] = useState('');
  const marksRef = useRef<Mark[]>([]);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    marksRef.current = marks;
  }, [marks]);

  const persist = useCallback(
    (next: Mark[]) => {
      marksRef.current = next;
      setMarks(next);
      api.readingAnnotations.put(surface, recordId, next).catch(() => {});
    },
    [recordId, surface]
  );

  useEffect(() => {
    if (!open || !recordId) return;
    let cancelled = false;
    api.readingAnnotations
      .get(surface, recordId)
      .then((res) => {
        if (cancelled) return;
        const loaded = (res.marks || []) as Mark[];
        const { marks: migrated, changed } = migrateLineCommentsToStickies(loaded);
        marksRef.current = migrated;
        setMarks(migrated);
        if (changed) void api.readingAnnotations.put(surface, recordId, migrated);
      })
      .catch(() => {
        if (!cancelled) setMarks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, recordId, surface]);

  useEffect(() => {
    if (!open) return undefined;
    const onMsg = (event: MessageEvent) => {
      if (event.data?.type === 'dorph-ann-focus' && String(event.data.recordId) === String(recordId)) {
        setFocusId(String(event.data.id || ''));
        return;
      }
      const next = acceptAnnotationMessage(event, recordId);
      if (!next) return;
      persist(next);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [open, persist, recordId]);

  useEffect(() => {
    if (!open || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage({ type: 'dorph-ann-sync', recordId, marks }, '*');
  }, [marks, open, recordId]);

  const addSticky = (color: string) => {
    const { x, y } = stickyPlacementIndex(marksRef.current);
    const sticky = createSticky({ color: color || 'amber', x, y });
    setFocusId(sticky.id);
    persist([...marksRef.current, sticky]);
  };

  const deleteFocused = () => {
    const id = focusId || marksRef.current.filter((m) => m.kind === 'sticky').slice(-1)[0]?.id;
    if (!id) return;
    persist(deleteMark(marksRef.current, id));
    setFocusId('');
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-[#0b1220]"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'HTML workspace'}
    >
      <div className="shrink-0 flex flex-wrap items-center gap-1 px-2 py-2 border-b border-[#34404D]">
        <span className="flex-1 min-w-0 text-sm font-medium text-[#E5EDF5] truncate">{title || 'HTML workspace'}</span>
        {PALETTE.map((color) => (
          <button
            key={color.id}
            type="button"
            aria-label={`Sticky color ${color.id}`}
            className={`h-5 w-5 rounded-sm border ${stickyColor === color.id ? 'border-[#E5EDF5]' : 'border-[#34404D]'}`}
            style={{ background: color.hex }}
            onClick={() => setStickyColor(color.id)}
          />
        ))}
        <button type="button" className="rounded-lg bg-[#65D6C4] text-[#11151B] text-xs font-medium px-2 py-1" onClick={() => addSticky(stickyColor)}>
          Add sticky note
        </button>
        <button type="button" className="rounded-lg bg-[#242D38] text-[#E5EDF5] text-xs px-2 py-1 border border-[#34404D]" onClick={deleteFocused}>
          Delete
        </button>
        <button type="button" className="rounded-lg text-[#91A0B1] text-xs px-2 py-1" onClick={onClose} aria-label="Close workspace">
          Close
        </button>
      </div>
      <iframe
        ref={iframeRef}
        title={title || 'HTML workspace'}
        className={darkPreviewIframeClass}
        srcDoc={withDarkPreviewSrcDoc(html || '<p>No HTML</p>', {
          marks,
          recordId,
          surface,
          stickyWorkspace: true,
        })}
      />
    </div>
  );
}