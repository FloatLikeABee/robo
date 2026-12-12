const fs = require('fs');
const path = require('path');

const read = (rel) => fs.readFileSync(path.join(__dirname, rel), 'utf8');

test('ScopedChatModal renders markdown answers with a copy button and sends via onSend', () => {
  const modal = read('ScopedChatModal.js');
  // Markdown rendering for answers
  expect(modal).toMatch(/import ReactMarkdown from 'react-markdown'/);
  expect(modal).toMatch(/<ReactMarkdown>\{msg\.text\}<\/ReactMarkdown>/);
  // One-click copy button, with an iframe-safe fallback
  expect(modal).toMatch(/const CopyButton/);
  expect(modal).toMatch(/navigator\.clipboard/);
  expect(modal).toMatch(/execCommand\('copy'\)/);
  // Caller supplies the scoped send function
  expect(modal).toMatch(/await onSend\(q\)/);
  // Enter sends, Shift+Enter is a newline
  expect(modal).toMatch(/e\.key === 'Enter' && !e\.shiftKey/);
});

test('assistants open a scoped chat backed by runAssistant', () => {
  const assistants = read('../pages/AssistantManager.js');
  expect(assistants).toMatch(/import ScopedChatModal/);
  expect(assistants).toMatch(/setChatAssistant\(a\)/);
  expect(assistants).toMatch(/api\.runAssistant\(chatAssistant\.id, q\)/);
});

test('RAG collections open a scoped chat backed by chatRAGCollection', () => {
  const rag = read('../pages/RAGManager.js');
  expect(rag).toMatch(/import ScopedChatModal/);
  expect(rag).toMatch(/setChatCollection\(collection\.name\)/);
  expect(rag).toMatch(/api\.chatRAGCollection\(chatCollection, q\)/);
});

test('api exposes chatRAGCollection hitting the collection chat endpoint', () => {
  const api = read('../services/api.js');
  expect(api).toMatch(/chatRAGCollection/);
  expect(api).toMatch(/\/rag\/collections\/\$\{collectionName\}\/chat/);
});
