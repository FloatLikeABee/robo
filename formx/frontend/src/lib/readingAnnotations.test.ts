import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  PALETTE,
  STICKY_SIZE,
  annotationCss,
  createComment,
  createHighlight,
  createSticky,
  deleteMark,
  gutterNumbersFromLineRects,
  highlightFill,
  highlightResult,
  locateQuote,
  migrateLineCommentsToStickies,
  noteAlpha,
  stickyPlacementIndex,
} from './readingAnnotations.ts';

function alpha(color: string): number {
  const match = color.match(/,\s*([0-9.]+)\)$/);
  assert.ok(match);
  return Number(match[1]);
}

test('palette has 12 translucent highlight colors', () => {
  assert.equal(PALETTE.length, 12);
  for (const color of PALETTE) {
    assert.ok(alpha(highlightFill(color.id)) < 0.4);
    assert.ok(noteAlpha(color.id) < 0.4);
  }
});

test('empty selection produces no mark', () => {
  assert.equal(createHighlight({ quote: '   ', color: 'mint' }), null);
});

test('prefix and suffix select the matching quote', () => {
  const src = 'a state and the state is here';
  const mark = createHighlight({ quote: 'state', prefix: 'the ', suffix: ' is', color: 'mint' });
  assert.ok(mark);
  assert.equal(locateQuote(src, mark).index, src.indexOf('the state is') + 4);
});

test('a missing quote is unanchored and kept', () => {
  const mark = createHighlight({ quote: 'missing words', color: 'blue' });
  assert.ok(mark);
  const located = locateQuote('the document has other words', mark);
  assert.equal(located.found, false);
  assert.equal(located.unanchored, true);
  assert.equal(mark.quote, 'missing words');
});

test('deleting a highlight drops its comment and deleting a comment keeps the highlight', () => {
  const highlight = createHighlight({ quote: 'state', color: 'mint' });
  assert.ok(highlight);
  const comment = createComment({ text: 'see lead', color: 'mint', anchorId: highlight.id, quote: 'state' });
  assert.ok(comment);
  assert.deepEqual(deleteMark([highlight, comment], comment.id).map((mark) => mark.id), [highlight.id]);
  assert.deepEqual(deleteMark([highlight, comment], highlight.id), []);
});

test('two visual lines produce two gutter numbers, not one number per paragraph', () => {
  const paragraph = 'one paragraph that wraps onto a second visual line';
  assert.equal(paragraph.includes('\n'), false);
  assert.deepEqual(gutterNumbersFromLineRects([{ top: 0, height: 20 }, { top: 22, height: 20 }]), [1, 2]);
  assert.deepEqual(gutterNumbersFromLineRects([{ top: 10, height: 20 }, { top: 11, height: 20 }]), [1]);
});

test('a line comment keeps its line and the panel stays translucent', () => {
  const mark = createComment({ text: 'on this line', line: 4, color: 'mint' });
  assert.ok(mark);
  assert.equal(mark.line, 4);
  assert.equal(mark.quote, '');
  const css = annotationCss();
  assert.match(css, /rgba\(101, 214, 196, 0\.18\)/);
  assert.doesNotMatch(css, /position:\s*fixed/);
  assert.match(css, /max-width:\s*600px/);
});

test('sticky marks default to 200px squares', () => {
  const sticky = createSticky({ text: 'hello', color: 'amber', x: 4, y: 8 });
  assert.equal(sticky.kind, 'sticky');
  assert.equal(sticky.width, STICKY_SIZE);
  assert.equal(sticky.height, STICKY_SIZE);
  assert.ok(stickyPlacementIndex([sticky]).y > 8);
});

test('migrateLineCommentsToStickies converts line comments', () => {
  const comment = createComment({ text: 'line note', line: 2, color: 'mint' });
  assert.ok(comment);
  const { marks, changed } = migrateLineCommentsToStickies([comment]);
  assert.equal(changed, true);
  assert.equal(marks[0].kind, 'sticky');
  assert.equal(marks[0].text, 'line note');
});

test('study notebook wires html sticky workspace', () => {
  const page = readFileSync(new URL('../pages/StudyNotebook.tsx', import.meta.url), 'utf8');
  assert.match(page, /HtmlStickyWorkspace/);
  assert.match(page, /Open HTML workspace/);
  assert.doesNotMatch(page, /lineNumberAt/);
  assert.match(annotationCss(), /ann-sticky/);
});

test('event detail highlight does not write mark tags into the stored markdown', () => {
  const markdown = 'A field report.';
  const result = highlightResult(markdown, 'field', 'coral');
  assert.equal(result.stored, markdown);
  assert.equal(result.stored.includes('<mark'), false);
  const events = readFileSync(new URL('../pages/EventsInfo.tsx', import.meta.url), 'utf8');
  const layer = readFileSync(new URL('../components/ReadingMarks.tsx', import.meta.url), 'utf8');
  assert.match(events, /AnnotationLayer/);
  assert.match(events, /<MarkdownDetailView value=\{drawerEvent\.detail \|\| ''\} \/>/);
  assert.equal(events.includes('<mark'), false);
  assert.match(layer, /Highlight /);
  assert.match(layer, /ann-note/);
});
