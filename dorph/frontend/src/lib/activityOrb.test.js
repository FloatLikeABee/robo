import { paintActivityOrb, prefersReducedMotion } from './activityOrb';
import { THEMES } from './themes/registry';

function mockCtx() {
  const ops = [];
  return {
    ops,
    globalAlpha: 1,
    fillStyle: '',
    clearRect: (...a) => ops.push(['clearRect', ...a]),
    beginPath: () => ops.push(['beginPath']),
    arc: (...a) => ops.push(['arc', ...a]),
    fill() {
      ops.push(['fill', this.fillStyle]);
    },
    createRadialGradient: () => ({ addColorStop() {} }),
  };
}

test('reduced motion paints a static core without particles', () => {
  const ctx = mockCtx();
  paintActivityOrb(ctx, { t: 1.2, reduced: true, size: 56 });
  const arcs = ctx.ops.filter((o) => o[0] === 'arc');
  expect(arcs.length).toBeGreaterThan(0);
  expect(arcs.length).toBeLessThan(6);
});

test('animated orb paints particles', () => {
  const ctx = mockCtx();
  paintActivityOrb(ctx, { t: 1.2, reduced: false, size: 56 });
  expect(ctx.ops.filter((o) => o[0] === 'arc').length).toBeGreaterThan(10);
});

test('orb uses the active theme accent, not a mint literal', () => {
  const ctx = mockCtx();
  paintActivityOrb(ctx, { reduced: true, tokens: THEMES['cyber-pulse'].tokens });
  expect(ctx.ops.some((o) => o[0] === 'fill' && o[1] === '#A78BFA')).toBe(true);
});

test('prefersReducedMotion reads matchMedia', () => {
  expect(prefersReducedMotion(() => ({ matches: true }))).toBe(true);
  expect(prefersReducedMotion(() => ({ matches: false }))).toBe(false);
});
