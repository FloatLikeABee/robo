const { stickPageSize, stickColumns, stickPage } = require('./stickNotePage');

test('21 stick notes put one card on page 2 at desktop width', () => {
  const notes = Array.from({ length: 21 }, (_, i) => ({ id: i }));
  expect(stickColumns(1280)).toBe(4);
  expect(stickPageSize(1280)).toBe(20);
  const first = stickPage(notes, 0, 20);
  const second = stickPage(notes, 1, 20);
  expect(first.items).toHaveLength(20);
  expect(second.items).toEqual([{ id: 20 }]);
});

test('a phone width uses 2 columns and 10 cards', () => {
  expect(stickColumns(390)).toBe(2);
  expect(stickPageSize(390)).toBe(10);
  const notes = Array.from({ length: 11 }, (_, i) => i);
  expect(stickPage(notes, 0, 10).items).toHaveLength(10);
});

test('search reset is page 0 of the matches', () => {
  const matches = [{ id: 1, title: 'Alpha' }];
  expect(stickPage(matches, 3, 20).page).toBe(0);
  expect(stickPage(matches, 3, 20).items).toEqual(matches);
});
