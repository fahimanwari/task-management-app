import React from 'react';
import { Box, Typography, Paper, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import LoginForm from '../components/LoginForm';
import LanguageSwitcher from '../components/LanguageSwitcher';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { useTranslation } from 'react-i18next';

const HomePage = () => {
  const { t } = useTranslation();

  const features = [
    t('login.feature1'),
    t('login.feature2'),
    t('login.feature3'),
  ];

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      {/* Brand panel — hidden on mobile */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flex: '0 0 42%',
          flexDirection: 'column',
          justifyContent: 'center',
          px: 6,
          background: 'linear-gradient(145deg, #1E1E2E 0%, #5E6AD2 100%)',
          color: '#F1F5F9',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2.5,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.25) 0%, rgba(139,92,246,0.45) 100%)',
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TaskAltIcon sx={{ fontSize: 28, color: '#fff' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700}>{t('common.appName')}</Typography>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>{t('common.appSubtitle')}</Typography>
          </Box>
        </Box>

        <Typography variant="h4" fontWeight={700} sx={{ mb: 2, lineHeight: 1.3 }}>
          {t('login.welcomeBack')}
        </Typography>
        <Typography variant="body1" sx={{ opacity: 0.85, mb: 4, maxWidth: 400 }}>
          {t('login.tagline')}
        </Typography>

        <List disablePadding>
          {features.map((feature) => (
            <ListItem key={feature} disableGutters sx={{ py: 0.75 }}>
              <ListItemIcon sx={{ minWidth: 36, color: '#A5B4FC' }}>
                <CheckCircleOutlineIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={feature} primaryTypographyProps={{ fontSize: '0.9rem' }} />
            </ListItem>
          ))}
        </List>
      </Box>

      {/* Login form panel */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          p: { xs: 2, sm: 4 },
          position: 'relative',
        }}
      >
        <Box sx={{ position: 'absolute', top: 16, insetInlineEnd: 16 }}>
          <LanguageSwitcher variant="light" />
        </Box>

        {/* Mobile brand header */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1.5, mb: 3 }}>
          <TaskAltIcon sx={{ fontSize: 32, color: 'primary.main' }} />
          <Typography variant="h6" fontWeight={700}>{t('common.appName')}</Typography>
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 4 },
            width: '100%',
            maxWidth: 420,
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
          }}
        >
          <LoginForm />
        </Paper>
      </Box>
    </Box>
  );
};

export default HomePage;
