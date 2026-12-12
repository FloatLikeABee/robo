import React, { useEffect, useRef, useState } from 'react';
import { hitNode, initPositions, paintGraph, screenToWorld, stepForce } from '../../lib/knowledgeGraph';
import { prefersReducedMotion } from '../../lib/activityOrb';

export default function KnowledgeGraphView({ nodes, edges, available, loaded, unavailable, empty }) {
  const canvasRef = useRef(null);
  const simRef = useRef({
    nodes: [],
    edges: [],
    transform: { x: 0, y: 0, k: 1 },
    selectedId: null,
    pointer: null,
  });
  const [selected, setSelected] = useState(null);

  const paint = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sim = simRef.current;
    paintGraph(ctx, {
      nodes: sim.nodes,
      edges: sim.edges,
      selectedId: sim.selectedId,
      transform: sim.transform,
      width: canvas.width,
      height: canvas.height,
    });
  };

  useEffect(() => {
    const onTheme = () => paint();
    window.addEventListener('dorph-chat-theme', onTheme);
    return () => window.removeEventListener('dorph-chat-theme', onTheme);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const width = Math.max(320, canvas.clientWidth || 640);
    const height = 280;
    canvas.width = width;
    canvas.height = height;
    const laid = initPositions(nodes || [], width, height);
    if (!prefersReducedMotion()) {
      for (let i = 0; i < 60; i += 1) stepForce(laid, edges || []);
    }
    simRef.current.nodes = laid;
    simRef.current.edges = edges || [];
    simRef.current.selectedId = null;
    setSelected(null);
    paint();
    return undefined;
  }, [nodes, edges, available]);

  const onPointerDown = (ev) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const world = screenToWorld(sx, sy, simRef.current.transform);
    const hit = hitNode(simRef.current.nodes, world.x, world.y);
    simRef.current.pointer = {
      sx,
      sy,
      hit,
      moved: false,
      panX: simRef.current.transform.x,
      panY: simRef.current.transform.y,
    };
  };

  const onPointerMove = (ev) => {
    const canvas = canvasRef.current;
    const ptr = simRef.current.pointer;
    if (!canvas || !ptr) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    if (Math.abs(sx - ptr.sx) + Math.abs(sy - ptr.sy) > 3) ptr.moved = true;
    if (ptr.hit) {
      const world = screenToWorld(sx, sy, simRef.current.transform);
      ptr.hit.x = world.x;
      ptr.hit.y = world.y;
      ptr.hit.vx = 0;
      ptr.hit.vy = 0;
    } else {
      simRef.current.transform.x = ptr.panX + (sx - ptr.sx);
      simRef.current.transform.y = ptr.panY + (sy - ptr.sy);
    }
    paint();
  };

  const onPointerUp = () => {
    const ptr = simRef.current.pointer;
    simRef.current.pointer = null;
    if (!ptr || ptr.moved) return;
    if (ptr.hit) {
      simRef.current.selectedId = ptr.hit.id;
      setSelected(ptr.hit);
      paint();
    }
  };

  const onWheel = (ev) => {
    ev.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const { transform } = simRef.current;
    const nextK = Math.min(3, Math.max(0.4, transform.k * (ev.deltaY < 0 ? 1.08 : 0.92)));
    const world = screenToWorld(sx, sy, transform);
    transform.k = nextK;
    transform.x = sx - world.x * nextK;
    transform.y = sy - world.y * nextK;
    paint();
  };

  if (!loaded) {
    return null;
  }
  if (!available) {
    return <p className="hybrid-hint">{unavailable}</p>;
  }
  if (!nodes?.length) {
    return <p className="hybrid-hint">{empty}</p>;
  }

  return (
    <div className="knowledge-graph-wrap">
      <canvas
        ref={canvasRef}
        className="knowledge-graph-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
      />
      {selected ? (
        <div className="knowledge-graph-detail">
          <strong>{selected.title || selected.id}</strong>
          <span>{selected.type}</span>
          {selected.summary ? <p>{selected.summary}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
