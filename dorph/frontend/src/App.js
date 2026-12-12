import React, { useState, useEffect } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import SkoolAiChat from './SkoolAiChat';
import { getAdminTheme } from './theme';
import { resolveChatTheme } from './lib/chatTheme';
import { resolveThemeId } from './lib/themes/registry';

function App() {
  const [themeId, setThemeId] = useState(() => resolveChatTheme());
  useEffect(() => {
    const fn = (e) => {
      setThemeId(resolveThemeId(e?.detail));
    };
    window.addEventListener('dorph-chat-theme', fn);
    return () => window.removeEventListener('dorph-chat-theme', fn);
  }, []);
  const theme = getAdminTheme(themeId);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <SkoolAiChat variant="page" enableFileUpload />
    </ThemeProvider>
  );
}

export default App;
