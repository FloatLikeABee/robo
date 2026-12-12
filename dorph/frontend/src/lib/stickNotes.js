export const STICKER_PALETTE = [
  '#151B23',
  '#191F28',
  '#1C2430',
  '#242D38',
  '#2A3440',
  '#11151B',
  '#1A222C',
  '#203040',
  '#1B2833',
  '#162028',
  '#253040',
  '#2C3848',
];

export const STICKER_TITLE_PALETTE = [
  '#3AA99A',
  '#2E8F82',
  '#3B6FB0',
  '#2F5A8C',
  '#34404D',
  '#1F6B62',
  '#3D5A80',
  '#2A4A6A',
  '#246B5E',
  '#4A5A6A',
  '#1E4D6B',
  '#2C6A5C',
];

function byId(a, b) {
  const an = Number(a.id);
  const bn = Number(b.id);
  if (Number.isFinite(an) && Number.isFinite(bn) && an !== bn) return an - bn;
  return String(a.id).localeCompare(String(b.id));
}

function paletteIndex(rows) {
  const sorted = [...(rows || [])].sort(byId);
  const index = new Map();
  sorted.forEach((row, i) => {
    index.set(row.id, i % STICKER_PALETTE.length);
  });
  return index;
}

/** Face colors from the full list sorted by id. Search must pass this same list, not the visible subset. */
export function stickerColorMap(rows) {
  const map = new Map();
  paletteIndex(rows).forEach((i, id) => {
    map.set(id, STICKER_PALETTE[i]);
  });
  return map;
}

/** Title-bar colors, paired with stickerColorMap by the same id order. */
export function stickerTitleColorMap(rows) {
  const map = new Map();
  paletteIndex(rows).forEach((i, id) => {
    map.set(id, STICKER_TITLE_PALETTE[i]);
  });
  return map;
}

export function filterStickNotes(rows, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return rows || [];
  return (rows || []).filter((row) => {
    const title = String(row.title || '').toLowerCase();
    const body = String(row.description || '').toLowerCase();
    return title.includes(q) || body.includes(q);
  });
}
