import {
  DEFAULT_THEME_ID,
  THEME_STORAGE_KEY,
  applyTheme,
  getTheme,
  resolveThemeId,
} from './themes/registry';

export const CHAT_THEME_KEY = THEME_STORAGE_KEY;
export const CHAT_THEME_DEFAULT = DEFAULT_THEME_ID;

export function resolveChatTheme() {
  try {
    const stored = localStorage.getItem(CHAT_THEME_KEY);
    const resolved = resolveThemeId(stored);
    if (stored !== resolved) {
      localStorage.setItem(CHAT_THEME_KEY, resolved);
    }
    return resolved;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function chatThemeToAdminMode(chatTheme) {
  return getTheme(chatTheme).scheme === 'light' ? 'light' : 'dark';
}

export { applyTheme, resolveThemeId };
