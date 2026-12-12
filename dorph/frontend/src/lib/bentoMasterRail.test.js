const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, rel), 'utf8');
}

test('bento master rail uses 8px gap, 16px corners, and a skeleton', () => {
  const css = read('../App.css');
  const rail = css.slice(css.indexOf('.bento-master-rail {'));
  expect(rail.slice(0, 160)).toMatch(/gap:\s*8px/);
  expect(css).toMatch(/\.bento-master-tile[\s\S]{0,220}border-radius:\s*16px/);
  expect(css).toMatch(/\.bento-master-tile[\s\S]{0,220}background:\s*var\(--chat-surface2\)/);
  expect(css).toMatch(/\.bento-master-tile\.is-selected[\s\S]{0,80}border-color:\s*var\(--chat-focus\)/);
  const src = read('../components/admin/BentoMasterRail.js');
  expect(src).toMatch(/bento-skeleton/);
  expect(src).toMatch(/loading/);
});

test('Timelines, Stories, and Research use the bento rail instead of a dense list', () => {
  ['../pages/admin/Timelines.js', '../pages/admin/BigNotes.js', '../pages/admin/Research.js'].forEach((rel) => {
    const src = read(rel);
    expect(src).toMatch(/BentoMasterRail/);
    expect(src).toMatch(/loading=\{loading\}/);
    expect(src).not.toMatch(/ListItemButton/);
  });
});

test('Stick notes grid uses 8px gap and 16px corners', () => {
  const src = read('../pages/admin/CaseTasks.js');
  expect(src).toMatch(/gap:\s*'8px'/);
  expect(src).toMatch(/borderRadius:\s*'16px'/);
});
