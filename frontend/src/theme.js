import { createTheme } from '@mui/material/styles';

const LIGHT = {
  bg: { default: '#F8FAFC', paper: '#FFFFFF' },
  text: { primary: '#111827', secondary: '#6B7280' },
  divider: '#E5E7EB',
  sidebar: { bg: '#1E1E2E', text: '#F1F5F9', muted: '#94A3B8' },
  header: { bg: '#FFFFFF', border: '#E5E7EB' },
};

const DARK = {
  bg: { default: '#0F0F13', paper: '#1A1A24' },
  text: { primary: '#F1F5F9', secondary: '#94A3B8' },
  divider: '#2E2E45',
  sidebar: { bg: '#141420', text: '#F1F5F9', muted: '#6B7280' },
  header: { bg: '#1A1A24', border: '#2E2E45' },
};

export const createAppTheme = (direction = 'rtl', language = 'fa', mode = 'light') => {
  const fontFamily =
    language === 'fa'
      ? '"Vazirmatn", "Inter", system-ui, sans-serif'
      : '"Inter", "Vazirmatn", system-ui, sans-serif';

  const colors = mode === 'dark' ? DARK : LIGHT;

  return createTheme({
    direction,
    palette: {
      mode,
      primary: {
        main: '#5E6AD2',
        light: mode === 'dark' ? '#2D2F5E' : '#EEF0FB',
        dark: '#4F58B8',
        contrastText: '#FFFFFF',
      },
      secondary: { main: '#64748B' },
      success: { main: '#16A34A' },
      warning: { main: '#D97706' },
      error:   { main: '#DC2626' },
      info:    { main: '#2563EB' },
      background: colors.bg,
      text: colors.text,
      divider: colors.divider,
    },
    typography: {
      fontFamily,
      h1: { fontWeight: 600, fontSize: '1.5rem' },
      h2: { fontWeight: 600, fontSize: '1.25rem' },
      h3: { fontWeight: 600, fontSize: '1rem' },
      h4: { fontWeight: 600, fontSize: '1.125rem' },
      h5: { fontWeight: 600, fontSize: '1rem' },
      h6: { fontWeight: 600, fontSize: '0.875rem' },
      body1: { fontSize: '0.875rem' },
      body2: { fontSize: '0.8125rem' },
      caption: { fontSize: '0.75rem' },
      button: { textTransform: 'none', fontWeight: 500 },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: colors.bg.default },
          '::-webkit-scrollbar': { width: 6, height: 6 },
          '::-webkit-scrollbar-track': { background: 'transparent' },
          '::-webkit-scrollbar-thumb': {
            background: mode === 'dark' ? '#3A3A55' : '#CBD5E1',
            borderRadius: 3,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
          },
          contained: {
            '&:hover': { boxShadow: '0 2px 8px rgba(94,106,210,0.35)' },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            border: `1px solid ${colors.divider}`,
            boxShadow: mode === 'dark' ? 'none' : '0 1px 3px rgba(0,0,0,0.06)',
            backgroundImage: 'none',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          elevation1: {
            boxShadow: mode === 'dark'
              ? '0 1px 3px rgba(0,0,0,0.4)'
              : '0 1px 3px rgba(0,0,0,0.08)',
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            boxShadow: `0 1px 0 ${colors.header.border}`,
            backgroundColor: colors.header.bg,
            color: colors.text.primary,
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { border: 'none', backgroundImage: 'none' },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            margin: '2px 8px',
            '&.Mui-selected': {
              backgroundColor: 'rgba(94,106,210,0.15)',
              '&:hover': { backgroundColor: 'rgba(94,106,210,0.22)' },
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: { root: { fontWeight: 500 } },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { backgroundImage: 'none' },
        },
      },
    },
  });
};

export const SIDEBAR_WIDTH = 240;
/* These are always dark (sidebar is always dark regardless of mode) */
export const SIDEBAR_BG = '#1E1E2E';
export const SIDEBAR_TEXT = '#F1F5F9';
export const SIDEBAR_TEXT_MUTED = '#94A3B8';

/* Helper to get sidebar colors in dark mode */
export const getSidebarColors = (mode) =>
  mode === 'dark'
    ? { bg: '#141420', text: '#F1F5F9', muted: '#6B7280' }
    : { bg: '#1E1E2E', text: '#F1F5F9', muted: '#94A3B8' };
