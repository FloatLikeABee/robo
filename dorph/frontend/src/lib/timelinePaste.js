/** Fill the new-timeline form. Does not save. */

export function parseTimelinePaste(raw) {
  const text = String(raw || '').trim();
  const match = text.match(/^\{\s*([\s\S]*?)\s*;\s*([\s\S]*?)\s*;\s*time range\s*-\s*\[([\s\S]*)\]\s*\}$/i);
  if (!match) return null;
  const events = match[3]
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const item = part.match(/^\d+\.\s*(.*?)\s+-\s+(.*)$/);
      if (!item) return null;
      return { time: item[1].trim(), detail: item[2].trim() };
    });
  if (events.some((event) => !event) || events.length === 0) return null;
  return { title: match[1].trim(), description: match[2].trim(), events };
}

export function unstructuredEvents(text) {
  const blocks = String(text || '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks.map((detail) => ({ time: '—', detail }));
}
