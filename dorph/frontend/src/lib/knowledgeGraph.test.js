import { capExplore, hitNode, initPositions, paintGraph } from './knowledgeGraph';
import { THEMES } from './themes/registry';

test('capExplore keeps edges among kept nodes', () => {
  const { nodes, edges } = capExplore(
    [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    [
      { from: 'a', to: 'b', relation: 'REL' },
      { from: 'b', to: 'c', relation: 'REL' },
    ],
    2,
  );
  expect(nodes.map((n) => n.id)).toEqual(['a', 'b']);
  expect(edges).toEqual([{ from: 'a', to: 'b', relation: 'REL' }]);
});

test('capExplore does not invent edges from a file list', () => {
  const { nodes, edges } = capExplore([{ id: 'file-1', title: 'notes.md', type: 'file' }], [], 80);
  expect(nodes).toHaveLength(1);
  expect(edges).toEqual([]);
});

test('paintGraph uses theme tokens, not a mint literal', () => {
  const fills = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    setTransform() {},
    clearRect() {},
    fillRect() {
      fills.push(this.fillStyle);
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    arc() {},
    fill() {
      fills.push(this.fillStyle);
    },
    fillText() {},
  };
  paintGraph(ctx, {
    nodes: [{ id: 'a', x: 0, y: 0, type: 'person', title: 'A' }],
    edges: [],
    selectedId: null,
    transform: { k: 1, x: 0, y: 0 },
    width: 10,
    height: 10,
    tokens: THEMES['cyber-pulse'].tokens,
  });
  expect(fills).toContain('#101018');
  expect(fills).toContain('#A78BFA');
});

test('hitNode returns the clicked node', () => {
  const nodes = initPositions(
    [
      { id: 'a', title: 'Alpha', type: 'person' },
      { id: 'b', title: 'Beta', type: 'org' },
    ],
    200,
    200,
  );
  const hit = hitNode(nodes, nodes[0].x, nodes[0].y);
  expect(hit.id).toBe('a');
  expect(hit.title).toBe('Alpha');
  expect(hit.type).toBe('person');
});
