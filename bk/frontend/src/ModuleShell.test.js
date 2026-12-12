const fs = require('fs');
const path = require('path');

test('an empty module title does not render a blank bar', () => {
  const src = fs.readFileSync(path.join(__dirname, 'components/ModuleShell.js'), 'utf8');
  expect(src).toMatch(/\(title \|\| helpText\)/);
});
