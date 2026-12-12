import fs from 'fs';
import path from 'path';
import { en, zh } from './messages';
import {
  cancelHeld,
  draftReady,
  dropEmptyAssistant,
  escapeKeepsDraft,
  holdDraft,
  isRequestCancelled,
  joinInterrupt,
} from './chatWait';

test('queue holds one draft and a second queue replaces it', () => {
  const first = holdDraft('first', null);
  const second = holdDraft('second', null);
  expect(first.text).toBe('first');
  expect(second.text).toBe('second');
  expect(second).not.toEqual(first);
});

test('cancel returns a held draft to an empty field and does not send', () => {
  const held = holdDraft('later', null);
  const restored = cancelHeld(held, '', null);
  expect(restored.send).toBe(false);
  expect(restored.text).toBe('later');
});

test('cancel keeps text already in the field', () => {
  const restored = cancelHeld(holdDraft('queued', null), 'still typing', null);
  expect(restored.send).toBe(false);
  expect(restored.text).toBe('still typing');
});

test('interrupt joins the previous prompt, a blank line, and the draft', () => {
  expect(joinInterrupt('analyze my career', 'focus on the last two years')).toBe(
    'analyze my career\n\nfocus on the last two years',
  );
});

test('an empty draft cannot queue or interrupt', () => {
  expect(draftReady('', null)).toBe(false);
  expect(holdDraft('  ', null)).toBe(null);
  expect(joinInterrupt('analyze my career', '   ')).toBe('analyze my career');
});

test('escape cancels without clearing the draft', () => {
  expect(escapeKeepsDraft('Escape', true, 'keep me')).toEqual({ cancel: true, draft: 'keep me' });
  expect(escapeKeepsDraft('Enter', true, 'keep me').cancel).toBe(false);
});

test('cancel and interrupt are not chat errors', () => {
  expect(isRequestCancelled({ name: 'AbortError' }, 'natural')).toBe(true);
  expect(isRequestCancelled(new Error('stream ended without done event'), 'cancel')).toBe(true);
  expect(isRequestCancelled(new Error('stream ended without done event'), 'interrupt')).toBe(true);
  expect(isRequestCancelled(new Error('nope'), 'natural')).toBe(false);
});

test('a cancelled stream bubble is not left as an empty answer', () => {
  const next = dropEmptyAssistant([
    { type: 'user', content: 'analyze my career' },
    { type: 'assistant', content: '', reasoning: '' },
  ]);
  expect(next).toEqual([{ type: 'user', content: 'analyze my career' }]);
});

test('waiting labels exist in English and Chinese', () => {
  for (const pack of [en, zh]) {
    expect(pack.waitingResponse).toBeTruthy();
    expect(pack.waitCancel).toBeTruthy();
    expect(pack.queueNext).toBeTruthy();
    expect(pack.interruptInsert).toBeTruthy();
  }
});

test('the composer cover names the three actions', () => {
  const source = fs.readFileSync(path.join(__dirname, '../SkoolAiChat.js'), 'utf8');
  expect(source).toMatch(/className="wait-cover"/);
  expect(source).toMatch(/t\('waitCancel'\)/);
  expect(source).toMatch(/t\('queueNext'\)/);
  expect(source).toMatch(/t\('interruptInsert'\)/);
});
