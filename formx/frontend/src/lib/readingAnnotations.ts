/** Marks live beside the document. Ids and alphas match the reading-annotation design. */

export type Mark = {
  id: string;
  kind: 'highlight' | 'comment' | 'sticky';
  color: string;
  quote: string;
  prefix: string;
  suffix: string;
  line: number | null;
  text: string;
  anchorId?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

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

function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function colorById(id: string) {
  return PALETTE.find((c) => c.id === id) || PALETTE[0];
}

export function highlightFill(id: string): string {
  return rgba(colorById(id).hex, HIGHLIGHT_ALPHA);
}

export function noteFill(id: string): string {
  return rgba(colorById(id).hex, NOTE_ALPHA);
}

export function noteBorder(id: string): string {
  return rgba(colorById(id).hex, BORDER_ALPHA);
}

let seq = 0;
function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}${seq.toString(36)}`;
}

export function createHighlight(input: { quote?: string; prefix?: string; suffix?: string; color?: string }): Mark | null {
  const text = String(input.quote || '').trim();
  if (!text) return null;
  return {
    id: nextId('h'),
    kind: 'highlight',
    color: input.color || 'mint',
    quote: text,
    prefix: String(input.prefix || ''),
    suffix: String(input.suffix || ''),
    line: null,
    text: '',
  };
}

export const STICKY_SIZE = 200;
export const STICKY_HEADER = 28;

export function createSticky(input: {
  text?: string;
  color?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
} = {}): Mark {
  return {
    id: nextId('s'),
    kind: 'sticky',
    color: input.color || 'amber',
    x: Number.isFinite(input.x) ? (input.x as number) : 48,
    y: Number.isFinite(input.y) ? (input.y as number) : 48,
    width: input.width || STICKY_SIZE,
    height: input.height || STICKY_SIZE,
    quote: '',
    prefix: '',
    suffix: '',
    line: null,
    text: String(input.text || ''),
  };
}

export function clampStickyPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  contentWidth: number,
  contentHeight: number
): { x: number; y: number } {
  const w = Math.min(contentWidth, width);
  const h = Math.min(contentHeight, height);
  return {
    x: Math.max(0, Math.min(x, Math.max(0, contentWidth - w))),
    y: Math.max(0, Math.min(y, Math.max(0, contentHeight - h))),
  };
}

export function stickyPlacementIndex(marks: Mark[]): { x: number; y: number } {
  const count = (marks || []).filter((m) => m.kind === 'sticky').length;
  return { x: 32 + (count % 4) * 16, y: 32 + count * 28 };
}

/** shortcut: 220px vertical stack, upgrade when overlap detection needed */
export function migrateLineCommentsToStickies(marks: Mark[]): { marks: Mark[]; changed: boolean } {
  const src = marks || [];
  let changed = false;
  const out: Mark[] = [];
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

export function createComment(input: {
  text?: string;
  color?: string;
  line?: number | null;
  quote?: string;
  anchorId?: string;
}): Mark | null {
  const note = String(input.text || '').trim();
  if (!note) return null;
  return {
    id: nextId('c'),
    kind: 'comment',
    color: input.color || 'mint',
    quote: String(input.quote || ''),
    prefix: '',
    suffix: '',
    line: input.line || null,
    text: note,
    anchorId: input.anchorId || '',
  };
}

export function deleteMark(marks: Mark[], id: string): Mark[] {
  const target = (marks || []).find((m) => m.id === id);
  if (!target) return (marks || []).slice();
  if (target.kind === 'highlight') {
    return marks.filter((m) => m.id !== id && m.anchorId !== id);
  }
  return marks.filter((m) => m.id !== id);
}

export function locateQuote(text: string, mark: { quote?: string; prefix?: string; suffix?: string }) {
  const quote = String((mark && mark.quote) || '');
  if (!quote) return { found: false, unanchored: true, index: -1 };
  const src = String(text || '');
  const prefix = String(mark.prefix || '');
  const suffix = String(mark.suffix || '');
  let from = 0;
  while (from <= src.length) {
    const idx = src.indexOf(quote, from);
    if (idx < 0) return { found: false, unanchored: true, index: -1 };
    const pre = src.slice(Math.max(0, idx - prefix.length), idx);
    const suf = src.slice(idx + quote.length, idx + quote.length + suffix.length);
    if ((!prefix || pre.endsWith(prefix)) && (!suffix || suf.startsWith(suffix))) {
      return { found: true, unanchored: false, index: idx };
    }
    from = idx + 1;
  }
  return { found: false, unanchored: true, index: -1 };
}

export function gutterLineBoxes(rects: { top: number; height?: number }[]): { top: number; height: number }[] {
  const sorted = (rects || []).slice().sort((a, b) => a.top - b.top);
  const lines: { top: number; height: number }[] = [];
  for (const rect of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - rect.top) < 2) continue;
    lines.push({ top: rect.top, height: rect.height || 0 });
  }
  return lines;
}

export function gutterNumbersFromLineRects(rects: { top: number; height?: number }[]): number[] {
  return gutterLineBoxes(rects).map((_, i) => i + 1);
}

export function lineNumberAt(rects: { top: number; height?: number }[], caretTop: number): number {
  const lines = gutterLineBoxes(rects);
  if (!lines.length) return 1;
  let n = 1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].top <= caretTop + 1) n = i + 1;
  }
  return n;
}

export function highlightResult(markdown: string, quote: string, color: string) {
  const mark = createHighlight({ quote, color, prefix: '', suffix: '' });
  return { stored: String(markdown ?? ''), marks: mark ? [mark] : [] };
}

export function annotationCss(): string {
  const hits = PALETTE.map((c) => `.ann-hit.ann-c-${c.id}{background:${highlightFill(c.id)};color:#E5EDF5}`).join('');
  const notes = PALETTE.map(
    (c) => `.ann-note.ann-c-${c.id}{background:${noteFill(c.id)};border:1px solid ${noteBorder(c.id)};border-left-width:2px}`
  ).join('');
  const stickies = PALETTE.map(
    (c) =>
      `.ann-sticky.ann-c-${c.id}{background:${noteFill(c.id)};border:1px solid ${noteBorder(c.id)};box-sizing:border-box}`
  ).join('');
  return `.ann-hit{color:#E5EDF5}${hits}.ann-note{position:absolute;right:8px;max-width:220px;padding:6px 8px;color:#E5EDF5;z-index:2}${notes}.ann-sticky{position:absolute;width:200px;height:200px;display:flex;flex-direction:column;color:#E5EDF5;pointer-events:auto;z-index:20;border-radius:4px;overflow:hidden}${stickies}.ann-sticky-head{height:28px;flex-shrink:0;cursor:grab;display:flex;align-items:center;padding:0 8px;font-size:11px;color:#91A0B1;user-select:none}.ann-sticky-body{flex:1;min-height:0;border:0;resize:none;background:transparent;color:#E5EDF5;padding:6px 8px;font:inherit}#ann-sticky-layer{pointer-events:none}@media (max-width:600px){.ann-note{position:relative;display:block;right:auto;margin:6px 0}}`;
}

export function acceptAnnotationMessage(event: MessageEvent, recordId: string): Mark[] | null {
  const data = event?.data as { type?: string; recordId?: string; marks?: Mark[] };
  if (!data || data.type !== 'dorph-ann') return null;
  if (String(data.recordId) !== String(recordId)) return null;
  return Array.isArray(data.marks) ? data.marks : null;
}

export function noteAlpha(id: string): number {
  const match = noteFill(id).match(/,\s*([0-9.]+)\)$/);
  return match ? Number(match[1]) : 1;
}

/** shortcut: quote must sit in one text node, upgrade when a highlight must cross elements */
export function findQuoteRange(root: HTMLElement, mark: { quote?: string; prefix?: string; suffix?: string }): Range | null {
  const quote = String(mark.quote || '');
  if (!quote) return null;
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const value = node.nodeValue || '';
    let from = 0;
    while (from <= value.length) {
      const idx = value.indexOf(quote, from);
      if (idx < 0) break;
      const prefix = String(mark.prefix || '');
      const suffix = String(mark.suffix || '');
      const pre = value.slice(Math.max(0, idx - prefix.length), idx);
      const suf = value.slice(idx + quote.length, idx + quote.length + suffix.length);
      if ((!prefix || pre.endsWith(prefix)) && (!suffix || suf.startsWith(suffix))) {
        const range = doc.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + quote.length);
        return range;
      }
      from = idx + 1;
    }
    node = walker.nextNode();
  }
  return null;
}

export function measureVisualLineBoxes(editor: HTMLElement): { top: number; height: number }[] {
  const scroller = editor.parentElement;
  const wrap = scroller?.parentElement?.parentElement || editor;
  const wrapTop = wrap.getBoundingClientRect().top;
  const found: { top: number; height: number }[] = [];
  const doc = editor.ownerDocument;
  const walker = doc.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const range = doc.createRange();
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i += 1) {
      const rect = rects[i];
      if (rect.height < 1) continue;
      found.push({ top: rect.top - wrapTop, height: rect.height });
    }
    node = walker.nextNode();
  }
  const lines = gutterLineBoxes(found);
  if (lines.length) return lines;
  const editorTop = editor.getBoundingClientRect().top - wrapTop;
  return [{ top: editorTop, height: 24 }];
}

export type Overlay = { top: number; left: number; width: number; height: number; color: string };

export function highlightOverlays(root: HTMLElement, marks: Mark[]): Overlay[] {
  const wrapTop = root.getBoundingClientRect().top;
  const wrapLeft = root.getBoundingClientRect().left;
  const out: Overlay[] = [];
  for (const mark of marks) {
    if (mark.kind !== 'highlight' || !mark.quote) continue;
    const range = findQuoteRange(root, mark);
    if (!range) continue;
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i += 1) {
      const rect = rects[i];
      if (rect.width < 1 || rect.height < 1) continue;
      out.push({
        top: rect.top - wrapTop,
        left: rect.left - wrapLeft,
        width: rect.width,
        height: rect.height,
        color: highlightFill(mark.color),
      });
    }
  }
  return out;
}
