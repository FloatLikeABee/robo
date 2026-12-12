import { structureFooterAction } from './scholarForgeFooter';

test('a saved writing plan offers generate instead of confirm', () => {
  expect(structureFooterAction(true)).toBe('generate');
});

test('no writing plan keeps confirm and build plan', () => {
  expect(structureFooterAction(false)).toBe('confirm');
  expect(structureFooterAction('')).toBe('confirm');
});
