import { CHAT_THEME_DEFAULT, CHAT_THEME_KEY, chatThemeToAdminMode, resolveChatTheme } from './chatTheme';

describe('chatTheme', () => {
  beforeEach(() => {
    localStorage.removeItem(CHAT_THEME_KEY);
  });

  test('migrates legacy dark to twilight', () => {
    localStorage.setItem(CHAT_THEME_KEY, 'dark');
    expect(resolveChatTheme()).toBe(CHAT_THEME_DEFAULT);
    expect(localStorage.getItem(CHAT_THEME_KEY)).toBe(CHAT_THEME_DEFAULT);
  });

  test('migrates legacy light to arctic-silver', () => {
    localStorage.setItem(CHAT_THEME_KEY, 'light');
    expect(resolveChatTheme()).toBe('arctic-silver');
    expect(localStorage.getItem(CHAT_THEME_KEY)).toBe('arctic-silver');
  });

  test('scheme maps to admin mode', () => {
    expect(chatThemeToAdminMode('twilight')).toBe('dark');
    expect(chatThemeToAdminMode('arctic-silver')).toBe('light');
    expect(chatThemeToAdminMode('light')).toBe('light');
  });
});
