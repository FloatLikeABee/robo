const TONES = 8;

/** Stable 0–7 tone from a note id. Looks random across a list; does not flicker on re-render. */
export function agentNoteTone(id) {
  const s = String(id ?? '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % TONES;
}

/** About one in four cards spans the bento row. */
export function agentNoteWide(id) {
  return agentNoteTone(id) % 4 === 0;
}
