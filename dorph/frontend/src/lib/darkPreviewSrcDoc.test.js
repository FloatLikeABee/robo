const fs = require('fs');
const path = require('path');
const { PALETTE } = require('./readingAnnotations');
const { withDarkPreviewSrcDoc } = require('./darkPreviewSrcDoc');

test('dark preview still injects the existing theme', () => {
  const html = withDarkPreviewSrcDoc('<p>Hello</p>');
  expect(html).toMatch(/color-scheme/);
  expect(html).toMatch(/scrollbar-color/);
  expect(html).not.toMatch(/ann-c-mint/);
  expect(html).not.toMatch(/sandbox/);
});

test('annotation host and 12 color classes appear only when marks are passed', () => {
  const html = withDarkPreviewSrcDoc('<p>Hello state</p>', {
    marks: [],
    recordId: '9',
    surface: 'timeline',
  });
  expect(html).toMatch(/parent\.postMessage/);
  expect(html).toMatch(/position:absolute/);
  expect(html).not.toMatch(/position:\s*fixed/);
  expect(html).toMatch(/rgba\(101, 214, 196, 0\.18\)/);
  expect(html).toMatch(/max-width:\s*600px/);
  for (const color of PALETTE) {
    expect(html).toContain(`ann-c-${color.id}`);
  }
});

test('sticky workspace script is injected when stickyWorkspace is set', () => {
  const html = withDarkPreviewSrcDoc('<p>Hello</p>', {
    marks: [{ id: 's1', kind: 'sticky', x: 8, y: 8, width: 200, height: 200, color: 'amber', text: '' }],
    recordId: '42',
    surface: 'story',
    stickyWorkspace: true,
  });
  expect(html).toMatch(/ann-sticky-layer/);
  expect(html).toMatch(/ann-sticky-head/);
  expect(html).toMatch(/ann-sticky-body/);
  expect(html).toMatch(/if\(!typing\(\)\) paint\(\)/);
});

test('preview frames do not add a sandbox attribute', () => {
  const frame = fs.readFileSync(path.join(__dirname, '../components/admin/AnnotatedHtmlFrame.js'), 'utf8');
  expect(frame).not.toMatch(/sandbox/);
  for (const file of ['CaseTasks.js', 'Timelines.js', 'Research.js', 'BigNotes.js']) {
    const page = fs.readFileSync(path.join(__dirname, '../pages/admin', file), 'utf8');
    expect(page).toMatch(/AnnotatedHtmlFrame/);
    expect(page).toMatch(/HtmlStickyWorkspace/);
    expect(page).toMatch(/Open workspace/);
  }
});
