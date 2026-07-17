import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Switch,
  FormControlLabel,
  Paper,
  IconButton,
  Tooltip,
  Divider,
  Chip,
  Alert
} from '@mui/material';
import {
  Notifications as NotificationIcon,
  NotificationsOff as NotificationOffIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
  Settings as SettingsIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

export default function NotificationSettings({ 
  open, 
  onClose, 
  onSettingsChange,
  settings = {
    notificationsEnabled: true,
    soundEnabled: true,
    mentionNotifications: true,
    messageNotifications: true
  }
}) {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const [localSettings, setLocalSettings] = useState(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSettingChange = (setting, value) => {
    const newSettings = { ...localSettings, [setting]: value };
    setLocalSettings(newSettings);
    
    // Save to localStorage
    localStorage.setItem('chatNotificationSettings', JSON.stringify(newSettings));
    
    // Notify parent component
    if (onSettingsChange) {
      onSettingsChange(newSettings);
    }
  };

  const getStatusText = () => {
    if (!localSettings.notificationsEnabled) {
      return isFa ? 'اعلان‌ها غیرفعال هستند' : 'Notifications are off';
    }
    if (!localSettings.soundEnabled) {
      return isFa ? 'اعلان‌ها فعال، صدا غیرفعال' : 'Notifications on, sound off';
    }
    return isFa ? 'اعلان‌ها و صدا فعال هستند' : 'Notifications and sound are on';
  };

  const getStatusColor = () => {
    if (!localSettings.notificationsEnabled) {
      return 'error';
    }
    if (!localSettings.soundEnabled) {
      return 'warning';
    }
    return 'success';
  };

  if (!open) return null;

  return (
    <Paper
      elevation={3}
      sx={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        p: 3,
        minWidth: 350,
        maxWidth: 400,
        zIndex: 2000,
        backgroundColor: 'background.paper',
        borderRadius: 2,
      }}
    >
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SettingsIcon color="primary" />
          <Typography variant="h6">{isFa ? 'تنظیمات اعلان‌ها' : 'Notification settings'}</Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </Box>

      {/* Status */}
      <Alert severity={getStatusColor()} sx={{ mb: 2 }}>
        <Typography variant="body2">
          {getStatusText()}
        </Typography>
      </Alert>

      <Divider sx={{ mb: 2 }} />

      {/* Settings */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Main notification toggle */}
        <FormControlLabel
          control={
            <Switch
              checked={localSettings.notificationsEnabled}
              onChange={(e) => handleSettingChange('notificationsEnabled', e.target.checked)}
              color="primary"
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {localSettings.notificationsEnabled ? <NotificationIcon /> : <NotificationOffIcon />}
              <Typography>{isFa ? 'اعلان‌های چت' : 'Chat notifications'}</Typography>
            </Box>
          }
        />

        {/* Sound toggle */}
        <FormControlLabel
          control={
            <Switch
              checked={localSettings.soundEnabled && localSettings.notificationsEnabled}
              onChange={(e) => handleSettingChange('soundEnabled', e.target.checked)}
              disabled={!localSettings.notificationsEnabled}
              color="primary"
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {localSettings.soundEnabled ? <VolumeUpIcon /> : <VolumeOffIcon />}
              <Typography>{isFa ? 'صدای اعلان' : 'Notification sound'}</Typography>
            </Box>
          }
        />

        <Divider />

        {/* Specific notification types */}
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          {isFa ? 'انواع اعلان‌ها:' : 'Notification types:'}
        </Typography>

        <FormControlLabel
          control={
            <Switch
              checked={localSettings.mentionNotifications && localSettings.notificationsEnabled}
              onChange={(e) => handleSettingChange('mentionNotifications', e.target.checked)}
              disabled={!localSettings.notificationsEnabled}
              color="primary"
            />
          }
          label={isFa ? 'اعلان منشن' : 'Mention alerts'}
        />

        <FormControlLabel
          control={
            <Switch
              checked={localSettings.messageNotifications && localSettings.notificationsEnabled}
              onChange={(e) => handleSettingChange('messageNotifications', e.target.checked)}
              disabled={!localSettings.notificationsEnabled}
              color="primary"
            />
          }
          label={isFa ? 'اعلان پیام جدید' : 'New message alerts'}
        />
      </Box>

      {/* Quick actions */}
      <Box sx={{ mt: 3, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Chip
          label={isFa ? 'فعال کردن همه' : 'Enable all'}
          size="small"
          onClick={() => handleSettingChange('notificationsEnabled', true)}
          color="primary"
          variant="outlined"
        />
        <Chip
          label={isFa ? 'غیرفعال کردن همه' : 'Disable all'}
          size="small"
          onClick={() => handleSettingChange('notificationsEnabled', false)}
          color="error"
          variant="outlined"
        />
      </Box>
    </Paper>
  );
} 