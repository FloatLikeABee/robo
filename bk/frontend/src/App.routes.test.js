const fs = require('fs');
const path = require('path');

const app = fs.readFileSync(path.join(__dirname, 'App.js'), 'utf8');

test('assistants is one screen and the old modules redirect', () => {
  expect(app).toMatch(/AssistantsWorkspace/);
  expect(app).toMatch(/path="\/rag" element=\{<Navigate to="\/assistants"/);
  expect(app).toMatch(/path="\/documents" element=\{<Navigate to="\/assistants"/);
  expect(app).toMatch(/path="\/status" element=\{<Navigate to="\/assistants"/);
  expect(app).not.toMatch(/<Header/);
  expect(app).not.toMatch(/PublishHub/);
  expect(app).not.toMatch(/SystemStatus/);
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  expect(html).toMatch(/<title>Assistants<\/title>/);
  expect(html).not.toMatch(/DorphTools/);
});
