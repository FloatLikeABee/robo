import { createTheme } from '@mui/material/styles';
import { getTheme, resolveThemeId } from './lib/themes/registry';
import { CHAT_THEME_KEY } from './lib/chatTheme';

const STORAGE_KEY = 'dorphdata-theme-mode';

export function getStoredThemeMode() {
  let stored = null;
  try {
    stored = localStorage.getItem(CHAT_THEME_KEY);
  } catch {}
  const scheme = getTheme(resolveThemeId(stored)).scheme;
  try {
    localStorage.setItem(STORAGE_KEY, scheme);
    localStorage.removeItem('morphdata-theme-mode');
  } catch {}
  return scheme;
}

export function getAdminTableHeaderBg() {
  return getTheme().tokens.surface2;
}

export function getAdminTableHeaderColor() {
  return getTheme().tokens.text;
}

export function setStoredThemeMode(mode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {}
}

export function getAdminTheme(themeId) {
  const appearance = getTheme(themeId);
  const t = appearance.tokens;
  const isDark = appearance.scheme !== 'light';

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: t.accent,
        light: t.accentSoft,
        dark: t.accentDim,
        contrastText: t.onAccent,
      },
      secondary: {
        main: t.highlight,
        light: t.highlightSoft,
        dark: t.highlight,
        contrastText: t.onAccent,
      },
      text: {
        primary: t.text,
        secondary: t.textMuted,
        disabled: t.textMuted,
      },
      divider: t.divider,
      action: {
        active: t.accent,
        hover: t.hover,
        selected: t.active,
        disabled: t.textMuted,
        disabledBackground: t.hover,
      },
      background: {
        default: t.pageBg,
        paper: t.surface,
      },
      success: { main: t.success },
      warning: { main: t.warning },
      error: { main: t.error },
      info: { main: t.info },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
            backgroundColor: t.pageBg,
            color: t.text,
            '@media (max-width:768px)': {
              fontSize: '16px',
              lineHeight: 1.5,
            },
          },
        },
      },
      MuiTypography: {
        styleOverrides: {
          body2: {
            '@media (max-width:768px)': {
              fontSize: '1rem',
              lineHeight: 1.5,
              overflowWrap: 'anywhere',
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            minHeight: 40,
            '@media (max-width:768px)': {
              minHeight: 44,
            },
            '&.MuiButton-textPrimary': {
              color: t.accent,
            },
            '&.MuiButton-textSecondary': {
              color: t.highlight,
            },
            '&.MuiButton-outlinedPrimary': {
              borderColor: t.border,
              color: t.accent,
            },
          },
          containedPrimary: {
            background: t.btnPrimaryBg,
            color: t.btnPrimaryFg,
            '&:hover': {
              background: t.accentSoft,
            },
          },
          sizeSmall: {
            '@media (max-width:768px)': {
              minHeight: 44,
              minWidth: 44,
              fontSize: '1rem',
            },
          },
          containedSecondary: {
            background: t.highlight,
            color: t.onAccent,
            '&:hover': {
              background: t.highlightSoft,
            },
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          message: {
            '@media (max-width:768px)': {
              fontSize: '1rem',
              lineHeight: 1.5,
              overflowWrap: 'anywhere',
            },
          },
          action: {
            '@media (max-width:768px)': {
              '& .MuiIconButton-root': {
                width: 44,
                height: 44,
                minWidth: 44,
                minHeight: 44,
              },
            },
          },
        },
      },
      MuiSnackbar: {
        styleOverrides: {
          root: {
            '@media (max-width:768px)': {
              left: 8,
              right: 8,
              width: 'auto',
              maxWidth: 'calc(100% - 16px)',
              bottom: 'max(8px, env(safe-area-inset-bottom))',
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            '&:hover': { backgroundColor: t.hover },
          },
          colorInherit: {
            color: t.text,
          },
        },
      },
      MuiTextField: {
        defaultProps: {
          size: 'small',
        },
        styleOverrides: {
          root: {
            '& .MuiInputBase-input': {
              fontSize: '16px',
              [`@media (min-width:${900}px)`]: {
                fontSize: '14px',
              },
            },
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: t.sidebar,
            borderRight: `1px solid ${t.border}`,
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            minHeight: 48,
            '&.Mui-selected': {
              backgroundColor: t.active,
              borderLeft: `1px solid ${t.focus}`,
            },
          },
        },
      },
    },
  });
}

export const adminTheme = getAdminTheme('twilight');
