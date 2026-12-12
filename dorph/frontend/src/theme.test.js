import { getAdminTheme } from './theme';

test('Arctic Silver uses dark ink on light paper', () => {
  const theme = getAdminTheme('arctic-silver');
  expect(theme.palette.mode).toBe('light');
  expect(theme.palette.background.paper).toBe('#FFFFFF');
  expect(theme.palette.text.primary).toBe('#1B2433');
  expect(theme.palette.primary.contrastText).toBe('#F8FAFC');
});

test('dark themes use a solid contained primary, not a gradient', () => {
  const theme = getAdminTheme('cyber-pulse');
  expect(theme.palette.mode).toBe('dark');
  expect(theme.components.MuiButton.styleOverrides.containedPrimary.background).toBe('#A78BFA');
  expect(String(theme.components.MuiButton.styleOverrides.containedPrimary.background)).not.toMatch(/gradient/);
});
