import React, { useEffect, useRef } from 'react';
import { paintActivityOrb, prefersReducedMotion } from '../../lib/activityOrb';

export default function ActivityOrb() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const size = 56;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const draw = (t = 0, reduced = prefersReducedMotion()) => {
      paintActivityOrb(ctx, { t, reduced, size });
    };
    if (prefersReducedMotion()) {
      draw(0, true);
      const onTheme = () => draw(0, true);
      window.addEventListener('dorph-chat-theme', onTheme);
      return () => window.removeEventListener('dorph-chat-theme', onTheme);
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      draw((now - start) / 1000, false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="ai-progress-orb" width={56} height={56} aria-hidden="true" />;
}
