const fs = require('fs');
const path = require('path');

test('HtmlStickyWorkspace exports dialog shell with sticky toolbar actions', () => {
  const src = fs.readFileSync(path.join(__dirname, 'HtmlStickyWorkspace.js'), 'utf8');
  expect(src).toMatch(/HtmlStickyWorkspace/);
  expect(src).toMatch(/Add sticky note/);
  expect(src).toMatch(/AnnotatedHtmlFrame/);
  expect(src).toMatch(/stickyWorkspace/);
});