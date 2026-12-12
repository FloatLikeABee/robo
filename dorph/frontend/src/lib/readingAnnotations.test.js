const {
  PALETTE,
  STICKY_SIZE,
  createHighlight,
  createComment,
  createSticky,
  deleteMark,
  locateQuote,
  gutterNumbersFromLineRects,
  highlightFill,
  noteFill,
  annotationCss,
  acceptAnnotationMessage,
  highlightResult,
  migrateLineCommentsToStickies,
  stickyUnderButton,
  withSingleSticky,
} = require('./readingAnnotations');

function alpha(color) {
  const match = String(color).match(/,\s*([0-9.]+)\)$/);
  if (!match) throw new Error(`no alpha in ${color}`);
  return Number(match[1]);
}

test('palette has 12 translucent highlight colors', () => {
  expect(PALETTE).toHaveLength(12);
  for (const color of PALETTE) {
    expect(alpha(highlightFill(color.id))).toBeLessThan(0.4);
    expect(alpha(noteFill(color.id))).toBeLessThan(0.4);
  }
});

test('empty selection produces no mark', () => {
  expect(createHighlight({ quote: '   ', color: 'mint' })).toBeNull();
});

test('prefix and suffix select the matching quote', () => {
  const src = 'a state and the state is here';
  const mark = createHighlight({ quote: 'state', prefix: 'the ', suffix: ' is', color: 'mint' });
  expect(locateQuote(src, mark).index).toBe(src.indexOf('the state is') + 4);
});

test('a missing quote is unanchored and kept', () => {
  const mark = createHighlight({ quote: 'missing words', color: 'blue' });
  const located = locateQuote('the document has other words', mark);
  expect(located.found).toBe(false);
  expect(located.unanchored).toBe(true);
  expect(mark.quote).toBe('missing words');
});

test('deleting a highlight drops its comment and deleting a comment keeps the highlight', () => {
  const highlight = createHighlight({ quote: 'state', color: 'mint' });
  const comment = createComment({ text: 'see lead', color: 'mint', anchorId: highlight.id, quote: 'state' });
  const kept = deleteMark([highlight, comment], comment.id);
  expect(kept.map((m) => m.id)).toEqual([highlight.id]);
  expect(deleteMark([highlight, comment], highlight.id)).toEqual([]);
});

test('two visual line rects from one paragraph yield two gutter numbers', () => {
  const paragraph = 'one paragraph that wraps onto a second visual line';
  expect(paragraph.includes('\n')).toBe(false);
  expect(gutterNumbersFromLineRects([{ top: 0, height: 20 }, { top: 22, height: 20 }])).toEqual([1, 2]);
  expect(gutterNumbersFromLineRects([{ top: 10, height: 20 }, { top: 11, height: 20 }])).toEqual([1]);
});

test('a highlight message for another record id is ignored', () => {
  const event = { data: { type: 'dorph-ann', recordId: '1', marks: [{ id: 'h' }] } };
  expect(acceptAnnotationMessage(event, '2')).toBeNull();
  expect(acceptAnnotationMessage(event, '1')).toEqual([{ id: 'h' }]);
});

test('comment panel css is translucent and not fixed', () => {
  const css = annotationCss();
  expect(css).toMatch(/rgba\(101, 214, 196, 0\.18\)/);
  expect(css).toMatch(/max-width:\s*600px/);
  expect(css).not.toMatch(/position:\s*fixed/);
  for (const color of PALETTE) {
    expect(css).toContain(`ann-c-${color.id}`);
  }
});

test('a new sticky replaces any other and sits under the add button', () => {
  const sticky = createSticky({ color: 'amber', x: 10, y: 20 });
  expect(sticky.width).toBe(STICKY_SIZE);
  expect(sticky.height).toBe(STICKY_SIZE);
  const pos = stickyUnderButton({
    anchorLeft: 640,
    anchorBottom: 40,
    frameLeft: 200,
    frameTop: 56,
    contentWidth: 900,
    contentHeight: 1200,
  });
  expect(pos).toEqual({ x: 440, y: 8 });
  const next = createSticky({ color: 'mint', x: pos.x, y: pos.y });
  const marks = withSingleSticky([sticky, { kind: 'highlight', id: 'h' }], next);
  expect(marks.filter((m) => m.kind === 'sticky')).toEqual([next]);
  expect(marks.some((m) => m.id === 'h')).toBe(true);
});

test('line comments migrate to positioned stickies', () => {
  const comment = createComment({ text: 'note', line: 3, color: 'mint' });
  const { marks, changed } = migrateLineCommentsToStickies([comment]);
  expect(changed).toBe(true);
  expect(marks[0].kind).toBe('sticky');
  expect(marks[0].text).toBe('note');
});

test('annotation css includes sticky classes', () => {
  expect(annotationCss()).toMatch(/ann-sticky/);
});

test('highlighting does not write mark tags into stored markdown', () => {
  const markdown = 'The state is a polity.';
  const result = highlightResult(markdown, 'state', 'mint');
  expect(result.stored).toBe(markdown);
  expect(result.stored.includes('<mark')).toBe(false);
  expect(result.marks[0].quote).toBe('state');
});
