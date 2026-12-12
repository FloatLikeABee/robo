const fs = require('fs');
const path = require('path');

test('DorphNotes drawer hosts Documents and Assistants does not render PublishHub', () => {
  const drawer = fs.readFileSync(path.join(__dirname, 'components/admin/AppDrawer.js'), 'utf8');
  const router = fs.readFileSync(path.join(__dirname, 'appRouter.js'), 'utf8');
  const assistants = fs.readFileSync(
    path.join(__dirname, '../../../bk/frontend/src/App.js'),
    'utf8',
  );
  expect(drawer).toMatch(/documents/);
  expect(router).toMatch(/path: 'documents'/);
  expect(router).toMatch(/path: 'user-settings'/);
  expect(router).toMatch(/case-tasks/);
  expect(router).not.toMatch(/UserSettings/);
  const documents = fs.readFileSync(path.join(__dirname, 'pages/admin/Documents.js'), 'utf8');
  expect(documents).not.toMatch(/Articles/);
  const forge = fs.readFileSync(path.join(__dirname, 'pages/admin/documents/ScholarForge.js'), 'utf8');
  expect(forge).toMatch(/Search projects/);
  expect(forge).toMatch(/min\(960px, 100vw\)/);
  expect(drawer).not.toMatch(/user-settings/);
  expect(assistants).not.toMatch(/PublishHub/);
});
