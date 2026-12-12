const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.join(__dirname, 'App.css'), 'utf8');
const aiTools = fs.readFileSync(path.join(__dirname, 'components/chat/AiToolsWorkspaceDrawer.js'), 'utf8');
const notes = fs.readFileSync(path.join(__dirname, 'components/chat/DorphNotesModal.js'), 'utf8');
const pew = fs.readFileSync(path.join(__dirname, 'components/chat/PewdysseusModal.js'), 'utf8');
const notable = fs.readFileSync(path.join(__dirname, 'components/chat/NotableModal.js'), 'utf8');
const messages = fs.readFileSync(path.join(__dirname, 'lib/messages.js'), 'utf8');
const chat = fs.readFileSync(path.join(__dirname, 'SkoolAiChat.js'), 'utf8');

function ruleBody(source, selector) {
  const start = source.indexOf(selector);
  if (start < 0) return '';
  const brace = source.indexOf('{', start);
  let depth = 0;
  for (let i = brace; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(brace + 1, i);
    }
  }
  return '';
}

test('shell modals share 96vw by 96dvh and are not capped at 1200px', () => {
  const body = ruleBody(css, '.hybrid-drawer.app-shell-modal');
  expect(body).toMatch(/width:\s*96vw/);
  expect(body).toMatch(/height:\s*96dvh/);
  expect(body).not.toMatch(/1200px/);
  expect(css).not.toMatch(/min\(96vw,\s*1200px\)/);
  expect(aiTools).toMatch(/app-shell-modal--full/);
  expect(aiTools).not.toMatch(/1200px/);
  expect(notes).toMatch(/app-shell-modal/);
  const full = ruleBody(css, '.hybrid-drawer.app-shell-modal.app-shell-modal--full');
  expect(full).toMatch(/height:\s*100dvh/);
  expect(notes).toMatch(/app-shell-modal--full/);
  expect(pew).toMatch(/app-shell-modal app-shell-modal--full/);
  expect(pew).toMatch(/http:\/\/127\.0\.0\.1:7011/);
  expect(pew).toMatch(/url\.hostname = host/);
  expect(pew).not.toMatch(/userspanel_token/);
  expect(pew).toMatch(/ai-tools-loading/);
  expect(pew).toMatch(/pewdysseusFail/);
  expect(pew).toMatch(/hybrid-drawer-head--compact/);
  expect(pew).not.toMatch(/pewdysseusSub/);
  expect(messages).toMatch(/\.\/start-all\.sh start pewdysseus/);
  expect(pew).not.toMatch(/1200px/);
});

test('header still opens DorphNotes and DorphTools and also Pewdysseus', () => {
  expect(chat).toMatch(/setDorphNotesOpen\(true\)/);
  expect(chat).toMatch(/setAiToolsOpen\(true\)/);
  expect(chat).toMatch(/label: t\('pewdysseus'\)/);
  expect(chat).toMatch(/<PewdysseusModal open=\{pewdysseusOpen\} onClose=\{\(\) => setPewdysseusOpen\(false\)\}/);
  expect(chat).toMatch(/label: t\('notable'\)/);
  expect(chat).toMatch(/<NotableModal open=\{notableOpen\} onClose=\{\(\) => setNotableOpen\(false\)\}/);
  expect(notable).toMatch(/http:\/\/127\.0\.0\.1:7021/);
  expect(notable).toMatch(/url\.hostname = host/);
  expect(notable).not.toMatch(/userspanel_token/);
  expect(notable).toMatch(/Escape/);
  expect(messages).toMatch(/\.\/start-all\.sh start notable/);
});
