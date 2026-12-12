import { providerSaveReady, modelIdsFromScan } from './chatProviderForm';

const fs = require('fs');
const path = require('path');

test('session rail keeps the provider settings control at the bottom', () => {
  const src = fs.readFileSync(path.join(__dirname, '../SkoolAiChat.js'), 'utf8');
  const aside = src.slice(src.indexOf('<aside'), src.indexOf('</aside>'));
  expect(aside).toMatch(/sidebar-provider-settings/);
  expect(aside.indexOf('sidebar-split-top')).toBeLessThan(aside.indexOf('sidebar-provider-settings'));
});

test('session rail stacks settings under a divider and hides the session scroller', () => {
  const css = fs.readFileSync(path.join(__dirname, '../App.css'), 'utf8');
  const cluster = css.slice(css.indexOf('.sidebar-settings-cluster {'));
  expect(cluster.slice(0, 280)).toMatch(/flex-direction:\s*column/);
  expect(cluster.slice(0, 280)).toMatch(/border-top:\s*1px solid var\(--chat-border\)/);
  const sessions = css.slice(css.indexOf('.sidebar-sessions {'));
  expect(sessions.slice(0, 220)).toMatch(/scrollbar-width:\s*none/);
  expect(css).toMatch(/\.sidebar-sessions::-webkit-scrollbar/);
});

test('Ollama can be saved without a key', () => {
  const providers = [
    { id: 'openai', requires_key: true },
    { id: 'ollama', requires_key: false },
  ];
  expect(providerSaveReady({
    provider: 'ollama', model: 'llama3', apiKey: '', keySet: false, providers,
  })).toBe(true);
  expect(providerSaveReady({
    provider: 'openai', model: 'gpt-4.1', apiKey: '', keySet: false, providers,
  })).toBe(false);
  expect(providerSaveReady({
    provider: 'openai', model: 'gpt-4.1', apiKey: '', keySet: true, providers,
  })).toBe(true);
});

test('scan ids come from the model list', () => {
  expect(modelIdsFromScan({ models: [{ id: 'llama3' }, { id: 'qwen2.5' }] })).toEqual(['llama3', 'qwen2.5']);
});
