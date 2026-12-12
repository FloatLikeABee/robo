/**
 * Dorph AI appearance themes.
 *
 * Add a theme: append one object to THEMES with a unique kebab `id`,
 * `scheme: 'dark' | 'light'`, name, tagline, mood, and every key in
 * THEME_TOKEN_KEYS. Gallery and applyTheme pick it up. Do not edit
 * individual UI components. Light schemes set scheme: 'light'.
 */
export const THEME_STORAGE_KEY = 'skool-ai-chat-theme';
export const DEFAULT_THEME_ID = 'twilight';
export const THEME_STYLE_ID = 'dorph-theme-tokens';

export const THEME_TOKEN_KEYS = [
  'pageBg',
  'panel',
  'sidebar',
  'navBg',
  'surface',
  'surface2',
  'card',
  'text',
  'textSecondary',
  'textMuted',
  'accent',
  'accentSoft',
  'accentDim',
  'highlight',
  'highlightSoft',
  'onAccent',
  'border',
  'divider',
  'hover',
  'active',
  'focus',
  'btnPrimaryBg',
  'btnPrimaryFg',
  'btnSecondaryBg',
  'btnSecondaryFg',
  'inputBg',
  'userBubble',
  'msgBg',
  'codeBg',
  'success',
  'warning',
  'error',
  'info',
  'scrollbarThumb',
  'scrollbarTrack',
  'overlay',
  'tooltipBg',
  'tooltipFg',
];

const TOKEN_TO_CSS = {
  pageBg: '--chat-page-bg',
  panel: '--chat-panel',
  sidebar: '--chat-sidebar',
  navBg: '--chat-nav-bg',
  surface: '--chat-surface',
  surface2: '--chat-surface2',
  card: '--chat-card',
  text: '--chat-text',
  textSecondary: '--chat-text-secondary',
  textMuted: '--chat-text-muted',
  accent: '--chat-accent',
  accentSoft: '--chat-accent-soft',
  accentDim: '--chat-accent-dim',
  highlight: '--chat-highlight',
  highlightSoft: '--chat-highlight-soft',
  onAccent: '--chat-on-accent',
  border: '--chat-border',
  divider: '--chat-divider',
  hover: '--chat-hover',
  active: '--chat-active',
  focus: '--chat-focus',
  btnPrimaryBg: '--chat-btn-primary-bg',
  btnPrimaryFg: '--chat-btn-primary-fg',
  btnSecondaryBg: '--chat-btn-secondary-bg',
  btnSecondaryFg: '--chat-btn-secondary-fg',
  inputBg: '--chat-input-bg',
  userBubble: '--chat-user-bubble',
  msgBg: '--chat-msg-bg',
  codeBg: '--chat-code-bg',
  success: '--chat-success',
  warning: '--chat-warning',
  error: '--chat-error',
  info: '--chat-info',
  scrollbarThumb: '--chat-scrollbar-thumb',
  scrollbarTrack: '--chat-scrollbar-track',
  overlay: '--chat-overlay',
  tooltipBg: '--chat-tooltip-bg',
  tooltipFg: '--chat-tooltip-fg',
};

function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgba(hex, a) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function tokens(core) {
  const scheme = core.scheme;
  const hoverA = scheme === 'light' ? 0.1 : 0.14;
  const activeA = scheme === 'light' ? 0.16 : 0.18;
  return {
    pageBg: core.pageBg,
    panel: core.panel,
    sidebar: core.sidebar,
    navBg: core.navBg || core.sidebar,
    surface: core.surface,
    surface2: core.surface2,
    card: core.card || core.surface,
    text: core.text,
    textSecondary: core.textSecondary,
    textMuted: core.textMuted,
    accent: core.accent,
    accentSoft: core.accentSoft,
    accentDim: core.accentDim,
    highlight: core.highlight,
    highlightSoft: core.highlightSoft,
    onAccent: core.onAccent,
    border: core.border,
    divider: core.divider || core.border,
    hover: core.hover || rgba(core.accent, hoverA),
    active: core.active || rgba(core.accent, activeA),
    focus: core.focus || core.accent,
    btnPrimaryBg: core.btnPrimaryBg || core.accent,
    btnPrimaryFg: core.btnPrimaryFg || core.onAccent,
    btnSecondaryBg: core.btnSecondaryBg || core.surface2,
    btnSecondaryFg: core.btnSecondaryFg || core.text,
    inputBg: core.inputBg || core.surface,
    userBubble: core.userBubble,
    msgBg: core.msgBg,
    codeBg: core.codeBg,
    success: core.success,
    warning: core.warning,
    error: core.error,
    info: core.info || core.highlight,
    scrollbarThumb: core.scrollbarThumb || core.border,
    scrollbarTrack: core.scrollbarTrack || core.panel,
    overlay: core.overlay || rgba(core.pageBg, scheme === 'light' ? 0.5 : 0.72),
    tooltipBg: core.tooltipBg || core.surface2,
    tooltipFg: core.tooltipFg || core.text,
  };
}

function theme(meta, core) {
  const t = tokens({ ...core, scheme: meta.scheme });
  return {
    ...meta,
    group: meta.scheme === 'light' ? 'Light' : 'Dark',
    swatches: [t.pageBg, t.surface2, t.accent, t.highlight],
    tokens: t,
  };
}

export const THEMES = {
  twilight: theme(
    {
      id: 'twilight',
      name: 'Graphite Aurora',
      tagline: 'Graphite, teal, and ice.',
      scheme: 'dark',
      mood: ['Restrained', 'Research', 'Precise'],
    },
    {
      pageBg: '#11151B',
      panel: '#151B23',
      sidebar: '#151B23',
      surface: '#191F28',
      surface2: '#242D38',
      text: '#E5EDF5',
      textSecondary: '#B4C0CC',
      textMuted: '#91A0B1',
      accent: '#65D6C4',
      accentSoft: '#8EE0D2',
      accentDim: '#3AA99A',
      highlight: '#83B9FF',
      highlightSoft: '#A8CFFF',
      onAccent: '#11151B',
      border: '#34404D',
      userBubble: '#242D38',
      msgBg: '#191F28',
      codeBg: '#11151B',
      success: '#55C99A',
      warning: '#E7B86A',
      error: '#EF777F',
      info: '#83B9FF',
    },
  ),
  'midnight-ocean': theme(
    {
      id: 'midnight-ocean',
      name: 'Midnight Ocean',
      tagline: 'Explore beyond the horizon.',
      scheme: 'dark',
      mood: ['Deep blue', 'Futuristic', 'Analytical'],
    },
    {
      pageBg: '#0B1220',
      panel: '#0E1730',
      sidebar: '#0E1730',
      surface: '#15203A',
      surface2: '#1C2B4A',
      text: '#E8F1FF',
      textSecondary: '#A9B8D4',
      textMuted: '#7E8FB0',
      accent: '#3B82F6',
      accentSoft: '#60A5FA',
      accentDim: '#1D4ED8',
      highlight: '#22D3EE',
      highlightSoft: '#67E8F9',
      onAccent: '#0B1220',
      border: '#2A3D63',
      userBubble: '#1C2B4A',
      msgBg: '#15203A',
      codeBg: '#0B1220',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
      info: '#38BDF8',
    },
  ),
  'emerald-forest': theme(
    {
      id: 'emerald-forest',
      name: 'Emerald Forest',
      tagline: 'A quieter kind of intelligence.',
      scheme: 'dark',
      mood: ['Organic', 'Sophisticated', 'Relaxed'],
    },
    {
      pageBg: '#0E1512',
      panel: '#121A16',
      sidebar: '#121A16',
      surface: '#18221C',
      surface2: '#22302A',
      text: '#E6F3EC',
      textSecondary: '#B7C9BE',
      textMuted: '#8FA89A',
      accent: '#3DDC97',
      accentSoft: '#6EE7B7',
      accentDim: '#059669',
      highlight: '#C5D9A8',
      highlightSoft: '#D9E8C4',
      onAccent: '#0E1512',
      border: '#334840',
      userBubble: '#22302A',
      msgBg: '#18221C',
      codeBg: '#0E1512',
      success: '#4ADE80',
      warning: '#E8C47A',
      error: '#E07A7A',
      info: '#6EE7B7',
    },
  ),
  'arctic-silver': theme(
    {
      id: 'arctic-silver',
      name: 'Arctic Silver',
      tagline: 'Clarity for complex thinking.',
      scheme: 'light',
      mood: ['Light', 'Crisp', 'Professional'],
    },
    {
      pageBg: '#F4F6FB',
      panel: '#EBEEF5',
      sidebar: '#EBEEF5',
      surface: '#FFFFFF',
      surface2: '#EBEEF5',
      text: '#1B2433',
      textSecondary: '#3D4B5F',
      textMuted: '#5B6B80',
      accent: '#2563EB',
      accentSoft: '#3B82F6',
      accentDim: '#1D4ED8',
      highlight: '#0D9488',
      highlightSoft: '#14B8A6',
      onAccent: '#F8FAFC',
      border: '#C9D2E3',
      userBubble: '#E8EEF8',
      msgBg: '#FFFFFF',
      codeBg: '#EEF2F7',
      success: '#15803D',
      warning: '#B45309',
      error: '#B91C1C',
      info: '#1D4ED8',
      overlay: 'rgba(27, 36, 51, 0.45)',
    },
  ),
  'rose-quartz': theme(
    {
      id: 'rose-quartz',
      name: 'Rose Quartz',
      tagline: 'Creativity meets intelligence.',
      scheme: 'dark',
      mood: ['Creative', 'Elegant', 'Expressive'],
    },
    {
      pageBg: '#1A1218',
      panel: '#20161E',
      sidebar: '#20161E',
      surface: '#2A1E28',
      surface2: '#352633',
      text: '#F3E8F0',
      textSecondary: '#D4BCC9',
      textMuted: '#B39AAB',
      accent: '#E8A0B8',
      accentSoft: '#F0B9CA',
      accentDim: '#BE6B88',
      highlight: '#C4B0E8',
      highlightSoft: '#D6C8F0',
      onAccent: '#1A1218',
      border: '#4A3948',
      userBubble: '#352633',
      msgBg: '#2A1E28',
      codeBg: '#1A1218',
      success: '#7BC49A',
      warning: '#E4B86A',
      error: '#E07A86',
      info: '#C4B0E8',
    },
  ),
  'cyber-pulse': theme(
    {
      id: 'cyber-pulse',
      name: 'Cyber Pulse',
      tagline: 'Your intelligence command center.',
      scheme: 'dark',
      mood: ['Experimental', 'Energetic', 'Digital'],
    },
    {
      pageBg: '#101018',
      panel: '#14141F',
      sidebar: '#14141F',
      surface: '#1A1A28',
      surface2: '#242436',
      text: '#EEEAF8',
      textSecondary: '#C4C0D8',
      textMuted: '#9B97B0',
      accent: '#A78BFA',
      accentSoft: '#C4B5FD',
      accentDim: '#7C3AED',
      highlight: '#2EE9C5',
      highlightSoft: '#5EEED4',
      onAccent: '#101018',
      border: '#35354C',
      userBubble: '#242436',
      msgBg: '#1A1A28',
      codeBg: '#101018',
      success: '#4ADE80',
      warning: '#FBBF24',
      error: '#F87171',
      info: '#2EE9C5',
    },
  ),
  'desert-dusk': theme(
    {
      id: 'desert-dusk',
      name: 'Desert Dusk',
      tagline: 'Warmth in a digital world.',
      scheme: 'dark',
      mood: ['Warm', 'Earthy', 'Premium'],
    },
    {
      pageBg: '#1A1410',
      panel: '#211A14',
      sidebar: '#211A14',
      surface: '#2A221A',
      surface2: '#3A2E24',
      text: '#F3E6D4',
      textSecondary: '#D4C0A8',
      textMuted: '#B8A090',
      accent: '#E0A15A',
      accentSoft: '#EBB87A',
      accentDim: '#C4843A',
      highlight: '#E8D5B0',
      highlightSoft: '#F0E4C8',
      onAccent: '#1A1410',
      border: '#4F4034',
      userBubble: '#3A2E24',
      msgBg: '#2A221A',
      codeBg: '#1A1410',
      success: '#7BC49A',
      warning: '#E0A15A',
      error: '#E07A7A',
      info: '#E8D5B0',
    },
  ),
  'lavender-nebula': theme(
    {
      id: 'lavender-nebula',
      name: 'Lavender Nebula',
      tagline: 'An imaginative intelligence space.',
      scheme: 'dark',
      mood: ['Atmospheric', 'Dreamlike', 'Refined'],
    },
    {
      pageBg: '#161422',
      panel: '#1B1828',
      sidebar: '#1B1828',
      surface: '#221F32',
      surface2: '#2C2940',
      text: '#ECE8F8',
      textSecondary: '#C8C0DC',
      textMuted: '#A39BB8',
      accent: '#B9A6F0',
      accentSoft: '#CDBFF5',
      accentDim: '#8B74D4',
      highlight: '#7EC8E8',
      highlightSoft: '#A5DBF0',
      onAccent: '#161422',
      border: '#3E3A55',
      userBubble: '#2C2940',
      msgBg: '#221F32',
      codeBg: '#161422',
      success: '#7BC49A',
      warning: '#E4B86A',
      error: '#E07A86',
      info: '#7EC8E8',
    },
  ),
};

const ALIASES = {
  dark: DEFAULT_THEME_ID,
  'graphite-aurora': DEFAULT_THEME_ID,
  light: 'arctic-silver',
};

export function resolveThemeId(raw) {
  if (raw == null || raw === '') return DEFAULT_THEME_ID;
  if (THEMES[raw]) return raw;
  if (ALIASES[raw]) return ALIASES[raw];
  return DEFAULT_THEME_ID;
}

export function getTheme(id) {
  let raw = id;
  if (raw == null || raw === '') {
    if (typeof document !== 'undefined') {
      raw = document.documentElement.getAttribute('data-chat-theme');
    }
  }
  return THEMES[resolveThemeId(raw)];
}

export function themeList() {
  return [
    THEMES.twilight,
    THEMES['midnight-ocean'],
    THEMES['emerald-forest'],
    THEMES['arctic-silver'],
    THEMES['rose-quartz'],
    THEMES['cyber-pulse'],
    THEMES['desert-dusk'],
    THEMES['lavender-nebula'],
  ];
}

function declarations(theme) {
  const t = theme.tokens;
  const lines = THEME_TOKEN_KEYS.map((key) => `${TOKEN_TO_CSS[key]}:${t[key]}`);
  lines.push(`--chat-card-warm:${t.sidebar}`);
  lines.push(`--chat-card-accent:${t.surface2}`);
  lines.push(`--chat-card-edge:${t.border}`);
  lines.push(`--chat-panel-border:${t.border}`);
  lines.push(`--chat-glass-bg:${t.surface}`);
  lines.push(`--chat-glass-border:${t.border}`);
  lines.push('--chat-glass-spec:none');
  lines.push(`--chat-attach-bg:${t.surface}`);
  return lines.join(';');
}

export function themeCssText() {
  const root = declarations(THEMES.twilight);
  const blocks = Object.values(THEMES)
    .map((th) => `[data-chat-theme='${th.id}']{${declarations(th)}}`)
    .join('');
  return `:root{${root}}${blocks}`;
}

export function injectThemeStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(THEME_STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = THEME_STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = themeCssText();
}

export function applyTheme(id) {
  const resolved = resolveThemeId(id);
  const theme = THEMES[resolved];
  try {
    localStorage.setItem(THEME_STORAGE_KEY, resolved);
  } catch {}
  if (typeof document !== 'undefined') {
    injectThemeStyles();
    const root = document.documentElement;
    root.setAttribute('data-chat-theme', resolved);
    root.style.colorScheme = theme.scheme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme.scheme);
    try {
      window.dispatchEvent(new CustomEvent('dorph-chat-theme', { detail: resolved }));
    } catch {}
  }
  return theme;
}
