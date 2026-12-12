import {
  DEFAULT_THEME_ID,
  THEME_STORAGE_KEY,
  THEME_TOKEN_KEYS,
  THEMES,
  applyTheme,
  getTheme,
  injectThemeStyles,
  resolveThemeId,
  themeCssText,
} from './registry';

describe('theme registry', () => {
  test('ships eight themes with Graphite Aurora as twilight default', () => {
    expect(Object.keys(THEMES).sort()).toEqual([
      'arctic-silver',
      'cyber-pulse',
      'desert-dusk',
      'emerald-forest',
      'lavender-nebula',
      'midnight-ocean',
      'rose-quartz',
      'twilight',
    ]);
    expect(DEFAULT_THEME_ID).toBe('twilight');
    expect(THEMES.twilight.name).toBe('Graphite Aurora');
    expect(THEMES.twilight.tokens.pageBg).toBe('#11151B');
    expect(THEMES.twilight.tokens.accent).toBe('#65D6C4');
  });

  test('every theme fills the same token keys', () => {
    expect(THEME_TOKEN_KEYS.length).toBeGreaterThan(20);
    Object.values(THEMES).forEach((theme) => {
      expect(Object.keys(theme.tokens).sort()).toEqual([...THEME_TOKEN_KEYS].sort());
      THEME_TOKEN_KEYS.forEach((key) => {
        expect(String(theme.tokens[key] || '')).not.toBe('');
      });
    });
  });

  test('resolveThemeId migrates aliases and unknown ids', () => {
    expect(resolveThemeId('')).toBe('twilight');
    expect(resolveThemeId(null)).toBe('twilight');
    expect(resolveThemeId('dark')).toBe('twilight');
    expect(resolveThemeId('graphite-aurora')).toBe('twilight');
    expect(resolveThemeId('nope')).toBe('twilight');
    expect(resolveThemeId('light')).toBe('arctic-silver');
    expect(resolveThemeId('midnight-ocean')).toBe('midnight-ocean');
  });

  test('midnight-ocean CSS vars apply on a subtree without changing html', () => {
    const htmlBefore = document.documentElement.getAttribute('data-chat-theme');
    injectThemeStyles();
    const node = document.createElement('div');
    node.setAttribute('data-chat-theme', 'midnight-ocean');
    document.body.appendChild(node);
    const cs = window.getComputedStyle(node);
    expect(cs.getPropertyValue('--chat-page-bg').trim()).toBe('#0B1220');
    expect(cs.getPropertyValue('--chat-accent').trim()).toBe('#3B82F6');
    expect(document.documentElement.getAttribute('data-chat-theme')).toBe(htmlBefore);
    expect(themeCssText()).toMatch(/:root\{--chat-page-bg:#11151B/);
    node.remove();
  });

  test('getTheme without an id follows the html attribute', () => {
    document.documentElement.setAttribute('data-chat-theme', 'cyber-pulse');
    expect(getTheme().id).toBe('cyber-pulse');
    document.documentElement.setAttribute('data-chat-theme', 'twilight');
    expect(getTheme().id).toBe('twilight');
  });

  test('applyTheme writes html, persists, and dispatches', () => {
    const seen = [];
    const fn = (e) => seen.push(e.detail);
    window.addEventListener('dorph-chat-theme', fn);
    applyTheme('rose-quartz');
    expect(document.documentElement.getAttribute('data-chat-theme')).toBe('rose-quartz');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('rose-quartz');
    expect(seen).toContain('rose-quartz');
    applyTheme('bogus');
    expect(document.documentElement.getAttribute('data-chat-theme')).toBe('twilight');
    window.removeEventListener('dorph-chat-theme', fn);
  });
});
