import { THEMES } from './registry';
import { aaPairs, contrastRatio } from './contrast';

test('all eight themes meet AA on body text and accent fill', () => {
  Object.values(THEMES).forEach((theme) => {
    aaPairs(theme.tokens).forEach((ratio) => {
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  });
});

test('fails when Arctic Silver body ink is light or a dark accent uses white ink', () => {
  expect(contrastRatio('#F4F6FB', '#F4F6FB')).toBeLessThan(4.5);
  expect(contrastRatio('#FFFFFF', '#E8A0B8')).toBeLessThan(4.5);
});
