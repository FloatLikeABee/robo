import { parseSSEBlock } from './chatStreamClient';

test('parses status events', () => {
  const { event, data } = parseSSEBlock('event: status\ndata: Searching Knowledge Library…');
  expect(event).toBe('status');
  expect(data).toBe('Searching Knowledge Library…');
});

test('parses content events', () => {
  const { event, data } = parseSSEBlock('event: content\ndata: hello');
  expect(event).toBe('content');
  expect(data).toBe('hello');
});
