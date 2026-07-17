import React from 'react';
import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../i18n/LanguageContext';

export default function LanguageSwitcher({ size = 'small', variant = 'dark' }) {
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation();

  const isDark = variant === 'dark';

  return (
    <Tooltip title={t('common.language')}>
      <ToggleButtonGroup
        size={size}
        value={language}
        exclusive
        onChange={(_, val) => val && setLanguage(val)}
        aria-label={t('common.language')}
        sx={{
          '& .MuiToggleButton-root': {
            px: 1.25,
            py: 0.25,
            fontSize: '0.7rem',
            fontWeight: 600,
            border: isDark ? '1px solid rgba(255,255,255,0.15)' : undefined,
            color: isDark ? '#94A3B8' : 'text.secondary',
            '&.Mui-selected': {
              bgcolor: isDark ? 'rgba(94,106,210,0.35)' : 'primary.light',
              color: isDark ? '#F1F5F9' : 'primary.main',
              '&:hover': {
                bgcolor: isDark ? 'rgba(94,106,210,0.45)' : 'primary.light',
              },
            },
          },
        }}
      >
        <ToggleButton value="fa">FA</ToggleButton>
        <ToggleButton value="en">EN</ToggleButton>
      </ToggleButtonGroup>
    </Tooltip>
  );
}
