const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, rel), 'utf8');
}

test('assistant cards are token surfaces without twilight selector forks', () => {
  const css = read('../App.css');
  expect(css).not.toMatch(/html\[data-chat-theme='twilight'\] \.assistant-bubble/);
  expect(css).not.toMatch(/html\[data-chat-theme='light'\] \{/);
  expect(css).toMatch(/:root \{[\s\S]*--chat-page-bg:\s*#11151B/);
  const assistant = css.slice(css.indexOf('.assistant-bubble {'));
  expect(assistant.slice(0, 280)).toMatch(/background:\s*var\(--chat-card\)/);
  const user = css.slice(css.indexOf('.user-bubble {'));
  expect(user.slice(0, 400)).toMatch(/background:\s*var\(--chat-user-bubble\)/);
  expect(user.slice(0, 500)).toMatch(/border-left:\s*1px solid var\(--chat-highlight\)/);
});

test('card titles use theme text ink', () => {
  const css = read('../App.css');
  const titles = css.slice(css.indexOf('.assistant-bubble h1'));
  expect(titles.slice(0, 400)).toMatch(/color:\s*var\(--chat-text\)/);
  expect(titles.slice(0, 400)).toMatch(/font-weight:\s*700/);
});

test('notes, content, tools, and skills cards share the lighter fill', () => {
  expect(read('../theme.js')).toMatch(/paper:\s*t\.surface/);
  expect(read('../../../../composerx/frontend/src/app.css')).toMatch(/--color-bg-elevated:\s*#191F28/);
  expect(read('../../../../bk/frontend/src/theme.js')).toMatch(/paper:\s*'#191F28'/);
  const skills = read('../App.css');
  const modal = skills.slice(skills.indexOf('.skills-modal {'), skills.indexOf('.skills-panel {'));
  expect(modal).toMatch(/var\(--chat-card\)/);
});

test('operator tokens drop purple accents; public forms and pixel art stay', () => {
  const composerDark = read('../../../../composerx/frontend/src/app.css');
  expect(composerDark).toMatch(/--color-primary:\s*#65D6C4/);
  expect(composerDark).not.toMatch(/--color-primary:\s*#8b5cf6/);
  expect(read('../../../../bk/frontend/src/theme.js')).not.toMatch(/accent:\s*'#8b5cf6'/);
  expect(read('../../../../formx/frontend/src/pages/PublicForm.tsx')).toMatch(/#8b5cf6/);
  expect(read('../lib/pixelGrid.js')).toMatch(/#38bdf8/);
});
