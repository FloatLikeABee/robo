import { getTheme } from './themes/registry';

export function sessionSwatchColors(tokens) {
  const t = tokens || getTheme().tokens;
  return [t.accent, t.highlight, t.success, t.accentDim, t.highlightSoft, t.accentSoft];
}

export const SESSION_SWATCH_COLORS = sessionSwatchColors(getTheme('twilight').tokens);

function hashSessionId(id) {
  const s = String(id || '');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function sessionColorsFor(ids, tokens) {
  const palette = sessionSwatchColors(tokens);
  const colors = [];
  let previous = null;
  (ids || []).forEach((id) => {
    const n = palette.length;
    const start = hashSessionId(id) % n;
    let color = palette[start];
    for (let k = 0; k < n; k += 1) {
      const candidate = palette[(start + k) % n];
      if (candidate !== previous) {
        color = candidate;
        break;
      }
    }
    colors.push(color);
    previous = color;
  });
  return colors;
}
