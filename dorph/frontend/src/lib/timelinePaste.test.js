const { parseTimelinePaste, unstructuredEvents } = require('./timelinePaste');

test('a two-event paste is editable before save', () => {
  const parsed = parseTimelinePaste('{Launch; A short description; time range - [1. 1990 - Started; 2. 2001 - Shipped]}');
  expect(parsed).toEqual({
    title: 'Launch',
    description: 'A short description',
    events: [
      { time: '1990', detail: 'Started' },
      { time: '2001', detail: 'Shipped' },
    ],
  });
  parsed.events[0].detail = 'Edited';
  expect(parsed.events[0].detail).toBe('Edited');
});

test('plain paragraphs keep the detail and placeholder the time', () => {
  expect(unstructuredEvents('First block.\n\nSecond block.')).toEqual([
    { time: '—', detail: 'First block.' },
    { time: '—', detail: 'Second block.' },
  ]);
});
