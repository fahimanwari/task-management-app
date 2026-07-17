import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { I18nextProvider } from 'react-i18next';
import i18n, { STORAGE_KEY } from './index';
import { createAppTheme } from '../theme';

const THEME_MODE_KEY = 'app_theme_mode';

const LanguageContext = createContext(null);

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(
    () => localStorage.getItem(STORAGE_KEY) || 'fa'
  );

  const [themeMode, setThemeModeState] = useState(
    () => localStorage.getItem(THEME_MODE_KEY) || 'light'
  );

  const direction = language === 'fa' ? 'rtl' : 'ltr';

  const theme = useMemo(
    () => createAppTheme(direction, language, themeMode),
    [direction, language, themeMode]
  );

  useEffect(() => {
    i18n.changeLanguage(language);
    localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    // Update browser tab title
    document.title = language === 'fa' ? 'سامانه مدیریت تسک' : 'Task Manager Pro';
  }, [language, direction]);

  useEffect(() => {
    localStorage.setItem(THEME_MODE_KEY, themeMode);
    document.documentElement.setAttribute('data-theme', themeMode);
  }, [themeMode]);

  const setLanguage = (lang) => {
    if (lang === 'fa' || lang === 'en') setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState(prev => (prev === 'fa' ? 'en' : 'fa'));
  };

  const setThemeMode = (mode) => {
    if (mode === 'light' || mode === 'dark') setThemeModeState(mode);
  };

  const toggleThemeMode = () => {
    setThemeModeState(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const value = {
    language, direction, setLanguage, toggleLanguage,
    themeMode, setThemeMode, toggleThemeMode,
    isDark: themeMode === 'dark',
  };

  return (
    <LanguageContext.Provider value={value}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </I18nextProvider>
    </LanguageContext.Provider>
  );
};
