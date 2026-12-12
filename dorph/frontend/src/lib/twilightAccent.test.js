import { THEMES } from './themes/registry';

const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, rel), 'utf8');
}

test('Graphite Aurora accent is mint, highlight is ice-blue, not purple', () => {
  expect(THEMES.twilight.tokens.accent).toBe('#65D6C4');
  expect(THEMES.twilight.tokens.highlight).toBe('#83B9FF');
  expect(THEMES.twilight.tokens.pageBg).toBe('#11151B');
  expect(THEMES.twilight.tokens.accent).not.toBe('#8b5cf6');
  expect(THEMES.twilight.tokens.highlight).not.toBe('#e879f9');
  const css = read('../App.css');
  expect(css).not.toMatch(/#8b5cf6/);
  expect(css).not.toMatch(/#e879f9/);
});

test('contained buttons are solid token fills, not a gradient', () => {
  const theme = read('../theme.js');
  expect(theme).not.toMatch(/linear-gradient/);
  expect(theme).toMatch(/background:\s*t\.btnPrimaryBg/);
});
