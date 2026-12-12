const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, rel), 'utf8');
}

test('generated overlay and compact skill stay Graphite Aurora', () => {
  const condensed = read('../../../../pkg/dorphai/htmlskill_condensed.md');
  expect(condensed).toMatch(/#11151B/);
  expect(condensed).toMatch(/#65D6C4/);
  expect(condensed).toMatch(/#83B9FF/);
  expect(condensed).toMatch(/#55C99A/);
  expect(read('../lib/darkPreviewSrcDoc.js')).toMatch(/#11151B/);
  expect(read('../lib/darkPreviewSrcDoc.js')).toMatch(/#65D6C4/);
  expect(read('../lib/contentsDataPublish.js')).toMatch(/background:#11151B/);
});

test('public forms, pixel art, and grill write stay put', () => {
  expect(read('../../../../formx/frontend/src/pages/PublicForm.tsx')).toMatch(/#8b5cf6/);
  expect(read('../lib/pixelGrid.js')).toMatch(/#38bdf8/);
  const grill = read('../components/notesTodos/grillHost.js');
  expect(grill).not.toMatch(/#8b5cf6/);
  expect(grill.toLowerCase()).not.toMatch(/colour codes/);
});

test('boot script maps light to arctic-silver and defaults twilight', () => {
  const html = read('../../public/index.html');
  expect(html).toMatch(/data-chat-theme="twilight"/);
  expect(html).toMatch(/k === 'light' \? 'arctic-silver'/);
});

test('App.js accepts any theme id for MUI', () => {
  const src = read('../App.js');
  expect(src).toMatch(/resolveThemeId/);
  expect(src).not.toMatch(/d === 'dark' \|\| d === 'light'/);
});
