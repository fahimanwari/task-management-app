import React, { useEffect, useRef } from 'react';
import { 
  Snackbar, 
  Alert, 
  AlertTitle, 
  Box, 
  Typography, 
  IconButton,
  Badge,
  Chip
} from '@mui/material';
import {
  Notifications as NotificationIcon,
  NotificationsOff as NotificationOffIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
  Close as CloseIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

// Notification sound (base64 encoded short beep)
const NOTIFICATION_SOUND = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT';

export default function ChatNotification({ 
  message, 
  type = 'info', 
  open, 
  onClose, 
  title = null,
  action = null,
  playSound = true,
  isMention = false,
  showBadge = false,
  badgeCount = 0
}) {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const audioRef = useRef(null);

  useEffect(() => {
    if (open && playSound && !isMention) {
      // Play notification sound
      if (audioRef.current) {
        audioRef.current.play().catch(err => console.log('Audio play failed:', err));
      }
    }
  }, [open, playSound, isMention]);

  const getAlertIcon = () => {
    switch (type) {
      case 'mention':
        return <PersonIcon />;
      case 'error':
        return <NotificationIcon color="error" />;
      case 'warning':
        return <NotificationIcon color="warning" />;
      case 'success':
        return <NotificationIcon color="success" />;
      default:
        return <NotificationIcon />;
    }
  };

  const getSeverity = () => {
    switch (type) {
      case 'mention':
        return 'info';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'success':
        return 'success';
      default:
        return 'info';
    }
  };

  const getTitle = () => {
    if (title) return title;
    switch (type) {
      case 'mention':
        return isFa ? 'شما منشن شدید!' : 'You were mentioned!';
      case 'error':
        return isFa ? 'خطا' : 'Error';
      case 'warning':
        return isFa ? 'هشدار' : 'Warning';
      case 'success':
        return isFa ? 'موفقیت' : 'Success';
      default:
        return isFa ? 'اعلان' : 'Notification';
    }
  };

  return (
    <>
      {/* Hidden audio element for notification sounds */}
      <audio ref={audioRef} src={NOTIFICATION_SOUND} preload="auto" />
      
      <Snackbar
        open={open}
        autoHideDuration={isMention ? 5000 : 4000}
        onClose={onClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ zIndex: 2000 }}
      >
        <Alert
          onClose={onClose}
          severity={getSeverity()}
          icon={getAlertIcon()}
          action={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {action && (
                <Chip
                  label={isFa ? 'مشاهده' : 'View'}
                  size="small"
                  onClick={action}
                  sx={{ 
                    cursor: 'pointer',
                    backgroundColor: 'primary.main',
                    color: 'white',
                    '&:hover': {
                      backgroundColor: 'primary.dark',
                    }
                  }}
                />
              )}
              <IconButton
                size="small"
                onClick={onClose}
                sx={{ color: 'inherit' }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          }
          sx={{
            width: '100%',
            minWidth: 300,
            maxWidth: 500,
            ...(isMention && {
              backgroundColor: 'primary.main',
              color: 'primary.contrastText',
              '& .MuiAlert-icon': {
                color: 'primary.contrastText',
              },
            }),
          }}
        >
          <AlertTitle sx={{ fontWeight: 600 }}>
            {getTitle()}
          </AlertTitle>
          <Typography variant="body2">
            {message}
          </Typography>
        </Alert>
      </Snackbar>
    </>
  );
} 