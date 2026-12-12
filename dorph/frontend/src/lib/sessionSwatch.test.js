import { SESSION_SWATCH_COLORS, sessionColorsFor, sessionSwatchColors } from './sessionSwatch';
import { THEMES } from './themes/registry';

test('session tiles stay in the twilight palette and neighbors differ', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
  const colors = sessionColorsFor(ids, THEMES.twilight.tokens);
  colors.forEach((color, i) => {
    expect(SESSION_SWATCH_COLORS).toContain(color);
    if (i > 0) expect(color).not.toBe(colors[i - 1]);
  });
  expect(new Set(colors).size).toBeLessThan(ids.length);
});

test('session tiles follow Cyber Pulse tokens', () => {
  const tokens = THEMES['cyber-pulse'].tokens;
  const palette = sessionSwatchColors(tokens);
  sessionColorsFor(['a', 'b', 'c'], tokens).forEach((color) => {
    expect(palette).toContain(color);
  });
  expect(palette).toContain('#A78BFA');
});
