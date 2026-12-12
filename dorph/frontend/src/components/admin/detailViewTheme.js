import { useTheme } from '@mui/material/styles';

export const NAV_HIGHLIGHT_BG_DARK = 'var(--chat-active)';
export const NAV_HIGHLIGHT_BG_NESTED_DARK = 'var(--chat-hover)';
export const NAV_HIGHLIGHT_ACCENT_DARK = 'var(--chat-focus)';
export const NAV_HIGHLIGHT_BORDER_DARK = '1px solid var(--chat-border)';

export const DETAIL_DRAWER_BG_DARK = 'var(--chat-page-bg)';
export const DETAIL_PANEL_BG_DARK = 'var(--chat-page-bg)';

export const DETAIL_CARD_BG_DARK = NAV_HIGHLIGHT_BG_DARK;
export const DETAIL_CARD_NESTED_BG_DARK = NAV_HIGHLIGHT_BG_NESTED_DARK;

export function getDetailCardSx(_isDark, { nested = false } = {}) {
  return {
    bgcolor: nested ? DETAIL_CARD_NESTED_BG_DARK : DETAIL_CARD_BG_DARK,
    border: NAV_HIGHLIGHT_BORDER_DARK,
    borderLeft: `1px solid ${NAV_HIGHLIGHT_ACCENT_DARK}`,
    boxShadow: 'none',
  };
}

export const DETAIL_CARD_SX_DARK = getDetailCardSx(true);

export function useDetailJsonSurfaceSx(options = {}) {
  useTheme();
  return getDetailCardSx(true, options);
}
