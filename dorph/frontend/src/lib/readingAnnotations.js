/** Marks live beside the document. Ids and alphas match the reading-annotation design. */

export const PALETTE = [
  { id: 'mint', hex: '#65D6C4' },
  { id: 'blue', hex: '#83B9FF' },
  { id: 'green', hex: '#55C99A' },
  { id: 'amber', hex: '#E6C07B' },
  { id: 'coral', hex: '#F0A08A' },
  { id: 'violet', hex: '#C4B5FD' },
  { id: 'pink', hex: '#F9A8D4' },
  { id: 'sky', hex: '#7DD3FC' },
  { id: 'lime', hex: '#BEF264' },
  { id: 'orange', hex: '#FDBA74' },
  { id: 'rose', hex: '#FDA4AF' },
  { id: 'teal', hex: '#2DD4BF' },
];

const HIGHLIGHT_ALPHA = 0.32;
const NOTE_ALPHA = 0.18;
const BORDER_ALPHA = 0.55;

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function colorById(id) {
  return PALETTE.find((c) => c.id === id) || PALETTE[0];
}

export function highlightFill(id) {
  return rgba(colorById(id).hex, HIGHLIGHT_ALPHA);
}

export function noteFill(id) {
  return rgba(colorById(id).hex, NOTE_ALPHA);
}

export function noteBorder(id) {
  return rgba(colorById(id).hex, BORDER_ALPHA);
}

let seq = 0;
function nextId(prefix) {
  seq += 1;
  return `${prefix}${seq.toString(36)}`;
}

export function createHighlight({ quote, prefix, suffix, color }) {
  const text = String(quote || '').trim();
  if (!text) return null;
  return {
    id: nextId('h'),
    kind: 'highlight',
    color: color || 'mint',
    quote: text,
    prefix: String(prefix || ''),
    suffix: String(suffix || ''),
    line: null,
    text: '',
  };
}

export const STICKY_SIZE = 200;
export const STICKY_HEADER = 28;

export function createSticky({ text, color, x, y, width, height } = {}) {
  return {
    id: nextId('s'),
    kind: 'sticky',
    color: color || 'amber',
    x: Number.isFinite(x) ? x : 48,
    y: Number.isFinite(y) ? y : 48,
    width: width || STICKY_SIZE,
    height: height || STICKY_SIZE,
    quote: '',
    prefix: '',
    suffix: '',
    line: null,
    text: String(text || ''),
  };
}

export function clampStickyPosition(x, y, width, height, contentWidth, contentHeight) {
  const w = Math.min(contentWidth, width);
  const h = Math.min(contentHeight, height);
  return {
    x: Math.max(0, Math.min(x, Math.max(0, contentWidth - w))),
    y: Math.max(0, Math.min(y, Math.max(0, contentHeight - h))),
  };
}

export function withSingleSticky(marks, sticky) {
  return [...(marks || []).filter((m) => m.kind !== 'sticky'), sticky];
}

/** Place the one note under the Add button, in document coordinates. */
export function stickyUnderButton({
  anchorLeft,
  anchorBottom,
  frameLeft,
  frameTop,
  scrollX = 0,
  scrollY = 0,
  contentWidth,
  contentHeight,
}) {
  const x = anchorLeft - frameLeft + scrollX;
  const below = anchorBottom - frameTop + scrollY;
  const y = Math.max(scrollY + 8, below + 8);
  return clampStickyPosition(
    x,
    y,
    STICKY_SIZE,
    STICKY_SIZE,
    contentWidth || STICKY_SIZE,
    contentHeight || STICKY_SIZE
  );
}

/** shortcut: 220px vertical stack, upgrade when overlap detection needed */
export function migrateLineCommentsToStickies(marks) {
  const src = marks || [];
  let changed = false;
  const out = [];
  let stack = 0;
  for (const m of src) {
    if (m.kind === 'comment') {
      changed = true;
      const sticky = createSticky({
        text: m.text,
        color: m.color,
        x: 16,
        y: 16 + stack * 220,
      });
      sticky.id = m.id;
      out.push(sticky);
      stack += 1;
      continue;
    }
    out.push(m);
  }
  return { marks: changed ? out : src.slice(), changed };
}

export function createComment({ text, color, line, quote, anchorId }) {
  const note = String(text || '').trim();
  if (!note) return null;
  return {
    id: nextId('c'),
    kind: 'comment',
    color: color || 'mint',
    quote: String(quote || ''),
    prefix: '',
    suffix: '',
    line: line || null,
    text: note,
    anchorId: anchorId || '',
  };
}

export function deleteMark(marks, id) {
  const target = (marks || []).find((m) => m.id === id);
  if (!target) return (marks || []).slice();
  if (target.kind === 'highlight') {
    return marks.filter((m) => m.id !== id && m.anchorId !== id);
  }
  if (target.kind === 'sticky') {
    return marks.filter((m) => m.id !== id);
  }
  return marks.filter((m) => m.id !== id);
}

/** Missing quote stays unanchored. It is not removed. */
export function locateQuote(text, mark) {
  const quote = String((mark && mark.quote) || '');
  if (!quote) return { found: false, unanchored: true };
  const src = String(text || '');
  const prefix = String(mark.prefix || '');
  const suffix = String(mark.suffix || '');
  let from = 0;
  while (from <= src.length) {
    const idx = src.indexOf(quote, from);
    if (idx < 0) return { found: false, unanchored: true };
    const pre = src.slice(Math.max(0, idx - prefix.length), idx);
    const suf = src.slice(idx + quote.length, idx + quote.length + suffix.length);
    if ((!prefix || pre.endsWith(prefix)) && (!suffix || suf.startsWith(suffix))) {
      return { found: true, unanchored: false, index: idx };
    }
    from = idx + 1;
  }
  return { found: false, unanchored: true };
}

/** Collapse client rects that share a visual line. One paragraph can be two numbers. */
export function gutterLineBoxes(rects) {
  const sorted = (rects || []).slice().sort((a, b) => a.top - b.top);
  const lines = [];
  for (const rect of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - rect.top) < 2) continue;
    lines.push({ top: rect.top, height: rect.height || 0 });
  }
  return lines;
}

export function gutterNumbersFromLineRects(rects) {
  return gutterLineBoxes(rects).map((_, i) => i + 1);
}

export function lineNumberAt(rects, caretTop) {
  const lines = gutterLineBoxes(rects);
  if (!lines.length) return 1;
  let n = 1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].top <= caretTop + 1) n = i + 1;
  }
  return n;
}

/** Highlight result never rewrites the stored markdown. */
export function highlightResult(markdown, quote, color) {
  const mark = createHighlight({ quote, color, prefix: '', suffix: '' });
  return { stored: String(markdown ?? ''), marks: mark ? [mark] : [] };
}

export function annotationCss() {
  const hits = PALETTE.map((c) => `.ann-hit.ann-c-${c.id}{background:${highlightFill(c.id)};color:#E5EDF5}`).join('');
  const notes = PALETTE.map(
    (c) => `.ann-note.ann-c-${c.id}{background:${noteFill(c.id)};border:1px solid ${noteBorder(c.id)};border-left-width:2px}`
  ).join('');
  const stickies = PALETTE.map(
    (c) =>
      `.ann-sticky.ann-c-${c.id}{background:${noteFill(c.id)};border:1px solid ${noteBorder(c.id)};box-sizing:border-box}`
  ).join('');
  return `.ann-hit{color:#E5EDF5}${hits}.ann-note{position:absolute;right:8px;max-width:220px;padding:6px 8px;color:#E5EDF5;z-index:2}${notes}.ann-sticky{position:absolute;width:200px;height:200px;display:flex;flex-direction:column;color:#E5EDF5;pointer-events:auto;z-index:20;border-radius:4px;overflow:hidden}${stickies}.ann-sticky-head{height:28px;flex-shrink:0;cursor:grab;display:flex;align-items:center;padding:0 8px;font-size:11px;color:#91A0B1;user-select:none}.ann-sticky-body{flex:1;min-height:0;border:0;resize:none;background:transparent;color:#E5EDF5;padding:6px 8px;font:inherit;pointer-events:auto;cursor:text}#ann-sticky-layer{pointer-events:none}@media (max-width:600px){.ann-note{position:relative;display:block;right:auto;margin:6px 0}}`;
}

export function acceptAnnotationMessage(event, recordId) {
  const data = event && event.data;
  if (!data || data.type !== 'dorph-ann') return null;
  if (String(data.recordId) !== String(recordId)) return null;
  return Array.isArray(data.marks) ? data.marks : null;
}
