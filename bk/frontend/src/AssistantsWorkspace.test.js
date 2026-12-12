const fs = require('fs');
const path = require('path');

const read = (rel) => fs.readFileSync(path.join(__dirname, rel), 'utf8');

test('assistants and RAG are fixed-size paged cards', () => {
  const workspace = read('pages/AssistantsWorkspace.js');
  const assistants = read('pages/AssistantManager.js');
  const rag = read('pages/RAGManager.js');
  const page = read('lib/cardPage.js');
  expect(workspace).toMatch(/AssistantManager/);
  expect(workspace).toMatch(/RAGManager/);
  expect(assistants).toMatch(/Search assistants/);
  expect(assistants).toMatch(/CARD_WIDTH/);
  expect(assistants).not.toMatch(/repeat\(4, minmax\(0, 1fr\)\)/);
  expect(rag).toMatch(/Search collections/);
  expect(rag).toMatch(/CARD_WIDTH/);
  expect(rag).not.toMatch(/rowsPerPage=\{50\}/);
  expect(page).toMatch(/export const CARD_WIDTH = 180/);
  expect(page).toMatch(/export const CARD_HEIGHT = 148/);
});
