import assert from 'node:assert/strict';
import test from 'node:test';
import { appendHtml, replaceSelectedHtml } from './studyNoteHtml.ts';

test('insert keeps prior user HTML', () => {
  assert.equal(appendHtml('<p>mine</p>', '<p>ai</p>'), '<p>mine</p><p>ai</p>');
  assert.equal(appendHtml('', '<p>ai</p>'), '<p>ai</p>');
});

test('replace selection swaps only the matched span', () => {
  assert.equal(replaceSelectedHtml('<p>one</p><p>two</p>', '<p>two</p>', '<p>2</p>'), '<p>one</p><p>2</p>');
});
