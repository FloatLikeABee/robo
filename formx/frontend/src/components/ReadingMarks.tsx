import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../lib/api';
import {
  PALETTE,
  annotationCss,
  createComment,
  createHighlight,
  deleteMark,
  findQuoteRange,
  highlightOverlays,
  type Mark,
  type Overlay,
} from '../lib/readingAnnotations';

export function ReadingToolbar({
  onHighlight,
  onComment,
  onClear,
}: {
  onHighlight: (color: string) => void;
  onComment: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 px-1 py-1">
      {PALETTE.map((color) => (
        <button
          key={color.id}
          type="button"
          aria-label={`Highlight ${color.id}`}
          className="h-5 w-5 rounded-sm border border-[#34404D]"
          style={{ background: color.hex }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onHighlight(color.id)}
        />
      ))}
      <button type="button" className="ml-1 text-xs text-[#E5EDF5]" onMouseDown={(event) => event.preventDefault()} onClick={onComment}>
        Comment
      </button>
      <button type="button" className="text-xs text-[#91A0B1]" onMouseDown={(event) => event.preventDefault()} onClick={onClear}>
        Clear
      </button>
    </div>
  );
}

function commentTop(root: HTMLElement, mark: Mark): number | null {
  if (!mark.quote) return null;
  const range = findQuoteRange(root, mark);
  if (!range) return null;
  const rect = range.getBoundingClientRect();
  return rect.top - root.getBoundingClientRect().top;
}

export function AnnotationLayer({
  recordId,
  markdown,
  children,
}: {
  recordId: string;
  markdown: string;
  children: ReactNode;
}) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [tops, setTops] = useState<Record<string, number | null>>({});
  const [root, setRoot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.readingAnnotations
      .get('event-info', recordId)
      .then((res) => {
        if (!cancelled) setMarks((res.marks || []) as Mark[]);
      })
      .catch(() => {
        if (!cancelled) setMarks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [recordId]);

  useEffect(() => {
    if (!root) return;
    setOverlays(highlightOverlays(root, marks));
    const next: Record<string, number | null> = {};
    for (const mark of marks) {
      if (mark.kind === 'comment') next[mark.id] = commentTop(root, mark);
    }
    setTops(next);
  }, [root, marks, markdown]);

  function save(next: Mark[]) {
    const previous = marks;
    setMarks(next);
    api.readingAnnotations.put('event-info', recordId, next).catch(() => setMarks(previous));
  }

  function selectionInRoot() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !root || !root.contains(sel.anchorNode)) return null;
    const quote = sel.toString();
    const value = sel.anchorNode?.textContent || '';
    const start = sel.anchorOffset;
    return {
      quote,
      prefix: value.slice(Math.max(0, start - 12), start),
      suffix: value.slice(start + quote.length, start + quote.length + 12),
    };
  }

  return (
    <div>
      <style>{annotationCss()}</style>
      <ReadingToolbar
        onHighlight={(color) => {
          const picked = selectionInRoot();
          if (!picked) return;
          const mark = createHighlight({ ...picked, color });
          if (!mark) return;
          save([...marks, mark]);
        }}
        onComment={() => {
          const picked = selectionInRoot();
          const text = window.prompt('Comment');
          if (!text) return;
          const mark = createComment({
            text,
            quote: picked?.quote || '',
            color: 'mint',
          });
          if (!mark) return;
          save([...marks, mark]);
        }}
        onClear={() => {
          const picked = selectionInRoot();
          if (!picked?.quote) return;
          const hit = marks.find((mark) => mark.kind === 'highlight' && mark.quote === picked.quote.trim());
          if (!hit) return;
          save(deleteMark(marks, hit.id));
        }}
      />
      <div ref={setRoot} className="relative">
        {children}
        {overlays.map((overlay, index) => (
          <span
            key={`${overlay.top}-${overlay.left}-${index}`}
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{
              top: overlay.top,
              left: overlay.left,
              width: overlay.width,
              height: overlay.height,
              background: overlay.color,
            }}
          />
        ))}
        {marks
          .filter((mark) => mark.kind === 'comment')
          .map((mark) => (
            <aside
              key={mark.id}
              className={`ann-note ann-c-${mark.color}`}
              style={tops[mark.id] == null ? { position: 'relative', right: 'auto' } : { top: tops[mark.id] ?? 0 }}
            >
              {mark.text}
              <button type="button" aria-label="Delete comment" className="ml-2" onClick={() => save(deleteMark(marks, mark.id))}>
                ×
              </button>
            </aside>
          ))}
      </div>
    </div>
  );
}
