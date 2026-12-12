import React, { useState, useMemo, useEffect, useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  ThemeProvider,
  CssBaseline,
  Box,
  IconButton,
  Typography,
} from '@mui/material';
import { getAdminTheme, setStoredThemeMode } from './theme';
import { resolveChatTheme } from './lib/chatTheme';
import { getTheme, resolveThemeId } from './lib/themes/registry';
import { PlatformUiProvider, usePlatformUi } from './PlatformUiContext';
import AppDrawer, { DRAWER_WIDTH } from './components/admin/AppDrawer';
import MenuIcon from '@mui/icons-material/Menu';
import { refreshDorphAuthSnapshot } from './auth/dorphSession';
import { releaseStuckOverlays } from './utils/releaseStuckOverlays';
import { useT } from './lib/localeReact';

function AdminLayoutInner() {
  const location = useLocation();
  const { labels } = usePlatformUi();
  const t = useT();
  const [themeId, setThemeId] = useState(() => resolveChatTheme());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const theme = useMemo(() => getAdminTheme(themeId), [themeId]);
  const scheme = getTheme(themeId).scheme;

  useEffect(() => {
    const fn = (e) => setThemeId(resolveThemeId(e?.detail));
    window.addEventListener('dorph-chat-theme', fn);
    return () => window.removeEventListener('dorph-chat-theme', fn);
  }, []);

  useEffect(() => {
    setStoredThemeMode(scheme);
    document.body.setAttribute('data-theme', scheme);
    document.documentElement.classList.add('dorph-data-app');
    document.body.classList.add('dorph-data-app');
    return () => {
      document.body.removeAttribute('data-theme');
      document.documentElement.classList.remove('dorph-data-app');
      document.body.classList.remove('dorph-data-app');
    };
  }, [scheme]);

  useEffect(() => {
    void refreshDorphAuthSnapshot();
  }, []);

  /** Close flyouts on navigation and drop orphaned MUI backdrop/scroll-lock layers. */
  useLayoutEffect(() => {
    setMobileNavOpen(false);
    releaseStuckOverlays();
  }, [location.pathname]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <Box
          sx={{
            display: 'flex',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            minHeight: '100dvh',
            height: '100dvh',
            maxHeight: '100dvh',
            overflow: 'hidden',
            bgcolor: 'background.default',
          }}
      >
        <AppDrawer mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            minHeight: 0,
            overflow: 'hidden',
            width: { xs: '100%', md: `calc(100% - ${DRAWER_WIDTH}px)` },
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              display: { xs: 'flex', md: 'none' },
              boxSizing: 'border-box',
              minHeight: 'calc(56px + env(safe-area-inset-top))',
              pl: 'max(8px, env(safe-area-inset-left))',
              pr: 'max(8px, env(safe-area-inset-right))',
              pt: 'env(safe-area-inset-top)',
              alignItems: 'center',
              justifyContent: 'space-between',
              bgcolor: 'background.paper',
              borderBottom: '1px solid',
              borderColor: 'divider',
              flexShrink: 0,
              gap: 0.5,
            }}
          >
            <IconButton
              aria-label={t('openNav')}
              onClick={() => setMobileNavOpen(true)}
              sx={{
                color: 'text.primary',
                width: 44,
                height: 44,
              }}
            >
              <MenuIcon />
            </IconButton>
            <Typography
              variant="subtitle1"
              fontWeight={700}
              noWrap
              sx={{
                flex: 1,
                minWidth: 0,
                color: 'primary.main',
                pl: 0.5,
              }}
            >
              {labels.product_name || t('dorphNotes')}
            </Typography>
          </Box>

          <Box
            key={location.pathname}
            sx={{
              flex: 1,
              minHeight: 0,
              px: { xs: 1, sm: 2 },
              py: { xs: 1, sm: 2 },
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Outlet />
          </Box>
          {/* Phone: reserve home-indicator space without a footer strip. */}
          <Box
            sx={{ display: { xs: 'block', sm: 'none' }, height: 'env(safe-area-inset-bottom)', flexShrink: 0 }}
            aria-hidden
          />
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default function AdminLayout() {
  return (
    <PlatformUiProvider>
      <AdminLayoutInner />
    </PlatformUiProvider>
  );
}
