const fs = require('fs');
const path = require('path');

test('knowledge library offers list and graph without a files tab', () => {
  const src = fs.readFileSync(path.join(__dirname, 'HybridContextDrawer.js'), 'utf8');
  expect(src).toContain("t('knowledgeList')");
  expect(src).toContain("t('knowledgeGraph')");
  expect(src).toContain('/api/graph/explore');
  expect(src).not.toMatch(/id: ['"]files['"]/);
  expect(src).not.toMatch(/Files workspace/);
});

test('skool chat uses a compact orb in the progress row', () => {
  const src = fs.readFileSync(path.join(__dirname, 'SkoolAiChat.js'), 'utf8');
  expect(src).toContain('ActivityOrb');
  expect(src).toContain('onStatus');
  expect(src).not.toContain('ai-progress-dot');
  expect(src).toContain('input-container');
  expect(src).not.toMatch(/full-screen aurora|nebula landing/i);
});
