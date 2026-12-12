import { getTheme } from './themes/registry';

const CHARGE = 420;
const SPRING = 0.02;
const SPRING_LEN = 72;
const DAMP = 0.82;

export function capExplore(nodes, edges, cap = 80) {
  const kept = (nodes || []).slice(0, cap);
  const ids = new Set(kept.map((n) => n.id));
  return {
    nodes: kept,
    edges: (edges || []).filter((e) => ids.has(e.from) && ids.has(e.to)),
  };
}

export function initPositions(nodes, width, height) {
  const n = nodes.length || 1;
  const r = Math.min(width, height) * 0.28;
  return nodes.map((node, i) => {
    const a = (i / n) * Math.PI * 2;
    return {
      ...node,
      x: width / 2 + Math.cos(a) * r,
      y: height / 2 + Math.sin(a) * r,
      vx: 0,
      vy: 0,
    };
  });
}

// ponytail: O(n²) charge for the 80-node explore cap; barnes-hut if the cap rises.
export function stepForce(nodes, edges) {
  const n = nodes.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      let dx = nodes[i].x - nodes[j].x;
      let dy = nodes[i].y - nodes[j].y;
      const d2 = dx * dx + dy * dy || 1;
      const f = CHARGE / d2;
      dx *= f;
      dy *= f;
      nodes[i].vx += dx;
      nodes[i].vy += dy;
      nodes[j].vx -= dx;
      nodes[j].vy -= dy;
    }
  }
  for (const e of edges || []) {
    const a = nodes.find((n) => n.id === e.from);
    const b = nodes.find((n) => n.id === e.to);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const k = (dist - SPRING_LEN) * SPRING;
    const fx = (dx / dist) * k;
    const fy = (dy / dist) * k;
    a.vx += fx;
    a.vy += fy;
    b.vx -= fx;
    b.vy -= fy;
  }
  for (const node of nodes) {
    node.vx *= DAMP;
    node.vy *= DAMP;
    node.x += node.vx;
    node.y += node.vy;
  }
  return nodes;
}

export function hitNode(nodes, x, y, r = 12) {
  const r2 = r * r;
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    const dx = nodes[i].x - x;
    const dy = nodes[i].y - y;
    if (dx * dx + dy * dy <= r2) return nodes[i];
  }
  return null;
}

export function screenToWorld(sx, sy, transform) {
  return {
    x: (sx - transform.x) / transform.k,
    y: (sy - transform.y) / transform.k,
  };
}

export function paintGraph(ctx, { nodes, edges, selectedId, transform, width, height, tokens }) {
  const tok = tokens || getTheme().tokens;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = tok.pageBg;
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(transform.k, 0, 0, transform.k, transform.x, transform.y);
  ctx.strokeStyle = tok.border;
  ctx.lineWidth = 1.2 / transform.k;
  for (const e of edges || []) {
    const a = nodes.find((n) => n.id === e.from);
    const b = nodes.find((n) => n.id === e.to);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const n of nodes) {
    const selected = n.id === selectedId;
    ctx.fillStyle = n.type === 'chunk' ? tok.highlight : tok.accent;
    ctx.beginPath();
    ctx.arc(n.x, n.y, selected ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tok.text;
    ctx.font = `${11 / transform.k}px sans-serif`;
    ctx.fillText(n.title || n.id, n.x + 10, n.y + 4);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
