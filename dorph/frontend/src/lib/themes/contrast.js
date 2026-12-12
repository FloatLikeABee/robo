function hexToRgb(hex) {
  const raw = String(hex || '').trim();
  if (!raw.startsWith('#') || (raw.length !== 4 && raw.length !== 7)) return null;
  const h = raw.slice(1);
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return null;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function channel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(a, b) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  if (!A || !B) return 0;
  const L1 = 0.2126 * channel(A.r) + 0.7152 * channel(A.g) + 0.0722 * channel(A.b);
  const L2 = 0.2126 * channel(B.r) + 0.7152 * channel(B.g) + 0.0722 * channel(B.b);
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

export function aaPairs(tokens) {
  return [
    contrastRatio(tokens.text, tokens.pageBg),
    contrastRatio(tokens.text, tokens.card),
    contrastRatio(tokens.onAccent, tokens.accent),
  ];
}
