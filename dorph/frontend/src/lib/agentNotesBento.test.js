import fs from 'fs';
import path from 'path';
import { agentNoteTone, agentNoteWide } from './agentNotesBento';

test('the same note id always gets the same tone and span', () => {
  expect(agentNoteTone(3)).toBe(agentNoteTone(3));
  expect(agentNoteWide(3)).toBe(agentNoteWide(3));
  expect(agentNoteTone(3)).not.toBe(agentNoteTone(4));
});

test('agent notes list is a two-column bento of colored cards', () => {
  const css = fs.readFileSync(path.join(__dirname, '../App.css'), 'utf8');
  const list = css.slice(css.indexOf('.agent-notes-list {'));
  expect(list.slice(0, 280)).toMatch(/display:\s*grid/);
  expect(list.slice(0, 280)).toMatch(/grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  expect(list.slice(0, 280)).toMatch(/gap:\s*8px/);
  expect(css).toMatch(/\.agent-notes-row[\s\S]{0,240}border-radius:\s*16px/);
  expect(css).toMatch(/\.agent-notes-row\.is-wide[\s\S]{0,80}grid-column:\s*1\s*\/\s*-1/);
  const tones = [...css.matchAll(/\.agent-notes-row\[data-tone='(\d+)'\]\s*\{[^}]*background:\s*(#[0-9A-Fa-f]{6})/g)];
  expect(tones.length).toBe(8);
  expect(new Set(tones.map((m) => m[2].toLowerCase())).size).toBe(8);
  const banned = /#8b5cf6|#a78bfa|#7c3aed|#e879f9|#221c34|#fde68a|#fdba74|#f97316/i;
  tones.forEach((m) => expect(m[2]).not.toMatch(banned));
});
