import { getTheme } from './themes/registry';

function rgb(hex) {
  const h = String(hex || '').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function prefersReducedMotion(matchMedia) {
  const mm = matchMedia || (typeof window !== 'undefined' ? window.matchMedia.bind(window) : undefined);
  try {
    return Boolean(mm && mm('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

export function paintActivityOrb(ctx, { t = 0, reduced = false, size = 56, tokens } = {}) {
  const tok = tokens || getTheme().tokens;
  const accent = tok.accent;
  const highlight = tok.highlight;
  const [ar, ag, ab] = rgb(accent);
  const [pr, pg, pb] = rgb(tok.pageBg);
  const cx = size / 2;
  const cy = size / 2;
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.48);
  g.addColorStop(0, `rgba(${ar},${ag},${ab},0.55)`);
  g.addColorStop(1, `rgba(${pr},${pg},${pb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  if (reduced) {
    return;
  }
  const n = 18;
  for (let i = 0; i < n; i += 1) {
    const a = t * 0.9 + (i / n) * Math.PI * 2;
    const r = size * (0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.3 + i)));
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a * 0.92) * r * 0.72;
    ctx.fillStyle = i % 2 ? highlight : accent;
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t + i);
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
