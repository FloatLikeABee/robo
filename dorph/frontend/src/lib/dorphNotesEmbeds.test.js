import { DORPH_NOTES_EMBEDS, resolveEmbedUrl, withSessionToken } from './dorphNotesEmbeds';

test('embed list is Study Notes and Contents & Data', () => {
  expect(DORPH_NOTES_EMBEDS.map((item) => item.label)).toEqual([
    'Study Notes',
    'Contents & Data',
  ]);
  expect(DORPH_NOTES_EMBEDS.some((item) => /data access/i.test(item.label))).toBe(false);
});

test('Study Notes opens Study Notebook and a blank production origin does not become a relative path', () => {
  expect(resolveEmbedUrl({ id: 'event-logs', nodeEnv: 'development', configured: '' })).toBe(
    'http://localhost:19909/study-notebook'
  );
  expect(resolveEmbedUrl({ id: 'event-logs', nodeEnv: 'production', configured: '' })).toBe('');
  expect(resolveEmbedUrl({ id: 'event-logs', nodeEnv: 'production', configured: 'http://127.0.0.1:19909' })).toBe('');
  expect(resolveEmbedUrl({
    id: 'event-logs',
    nodeEnv: 'production',
    configured: 'https://logs.example',
  })).toBe('https://logs.example/study-notebook');
});

test('embed URL carries the Dorph bearer', () => {
  expect(withSessionToken('https://projects.example', 'abc')).toBe(
    'https://projects.example/?userspanel_token=abc'
  );
  expect(withSessionToken('', 'abc')).toBe('');
});
