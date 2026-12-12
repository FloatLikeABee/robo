import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('operator Events & Info Import is not violet', () => {
  const src = fs.readFileSync(path.join(root, 'pages/EventsInfo.tsx'), 'utf8');
  assert.equal(src.includes('bg-violet-600'), false);
  assert.equal(src.includes('bg-[#65D6C4]'), true);
});

test('public form keeps purple primary', () => {
  const src = fs.readFileSync(path.join(root, 'pages/PublicForm.tsx'), 'utf8');
  assert.equal(src.includes('#8b5cf6'), true);
});

test('AI panel starts closed', () => {
  const src = fs.readFileSync(path.join(root, 'pages/StudyNotebook.tsx'), 'utf8');
  assert.equal(src.includes('const [aiOpen, setAiOpen] = useState(false)'), true);
  assert.equal(src.includes('{aiOpen ?'), true);
});

test('Study Notebook has no favorites recents or pin; notes open in a modal', () => {
  const src = fs.readFileSync(path.join(root, 'pages/StudyNotebook.tsx'), 'utf8');
  assert.equal(src.includes("t('favorites')"), false);
  assert.equal(src.includes("t('recents')"), false);
  assert.equal(src.includes('togglePin'), false);
  assert.equal(/Unpin|\bPin\b/.test(src), false);
  assert.equal(src.includes('role="dialog"'), true);
  assert.equal(src.includes('openNote'), true);
  assert.equal(src.includes('saveNotebookTitle'), true);
  assert.equal(src.includes("t('renameNotebook')"), true);
  assert.equal(src.includes('nbTitleRef.current?.value'), true);
  assert.equal(src.includes('removeNote'), true);
  assert.equal(src.includes("t('deleteNote')"), true);
  assert.equal(src.includes('removeNotebook'), true);
  assert.equal(src.includes("t('deleteNotebook')"), true);
  assert.equal(src.includes('studyNotebooks.delete('), true);
  assert.equal(src.includes('useConfirm'), true);
  assert.equal(src.includes("querySelector('[role=\"alertdialog\"]')"), true);
  assert.equal(src.includes('max-w-4xl'), false);
  assert.equal(src.includes('flex-1 min-h-0 w-full flex flex-col'), true);
});

test('Study Notebook tab sits ahead of Events & Info; survey-bot still redirects', () => {
  const layout = fs.readFileSync(path.join(root, 'components/Layout.tsx'), 'utf8');
  assert.equal(layout.includes('to="/study-notebook"'), true);
  assert.equal(layout.includes("t('studyNotebook')"), true);
  assert.ok(layout.indexOf('to="/study-notebook"') < layout.indexOf('to="/events-info"'));
  const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  assert.equal(app.includes('path="study-notebook"'), true);
  assert.match(app, /index element=\{<Navigate to="\/study-notebook"/);
  assert.match(app, /path="survey-bot"[^>]*to="\/events-info"/);
});
