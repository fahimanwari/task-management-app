import React from 'react';
import { Box, Typography, IconButton, Badge, Tooltip, Button, Chip } from '@mui/material';
import { 
  Notifications as NotificationIcon, 
  NotificationsOff as NotificationOffIcon,
  People as PeopleIcon,
  PushPin as PinIcon,
  History as HistoryIcon,
  Chat as ChatIcon
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import TypingIndicator from './TypingIndicator';

export default function ChatHeader({
  isWindowFocused,
  mentionCount,
  notificationSettings,
  setShowNotificationSettings,
  handleSearchResults,
  searchActive,
  handleClearSearch,
  projectName = 'Project',
  connected = false,
  showSidebar = false,
  onShowMembers,
  onShowPinnedMessages,
  onShowAuditLog
}) {
  const { t } = useTranslation();

  return (
    <Box sx={{ 
      p: 1.5, 
      borderBottom: '1px solid', 
      borderColor: 'divider', 
      backgroundColor: 'background.paper', 
      display: 'flex', 
      flexDirection: 'column', 
      gap: 0.5 
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, flexWrap: 'wrap' }}>
          <ChatIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', fontSize: '1rem' }}>
            {t('chat.title')}: {projectName}
          </Typography>
          <Chip
            label={connected ? t('chat.connected') : t('chat.disconnected')}
            color={connected ? 'success' : 'error'}
            size="small"
            variant="outlined"
          />
          <Chip
            label={isWindowFocused ? t('chat.present') : t('chat.away')}
            size="small"
            color={isWindowFocused ? 'success' : 'default'}
            variant="outlined"
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title={t('chat.members')} arrow>
            <Button
              size="small"
              variant={showSidebar ? 'contained' : 'outlined'}
              startIcon={<PeopleIcon />}
              onClick={onShowMembers}
              sx={{ minWidth: 'auto', px: 1.5 }}
            >
              {showSidebar ? t('chat.closeSidebar') : t('chat.members')}
            </Button>
          </Tooltip>

          <Tooltip title={t('dashboard.notifications')} arrow>
            <IconButton size="small" onClick={() => setShowNotificationSettings?.(true)}>
              <Badge badgeContent={mentionCount} color="error">
                {notificationSettings?.messageNotifications ? (
                  <NotificationIcon fontSize="small" />
                ) : (
                  <NotificationOffIcon fontSize="small" />
                )}
              </Badge>
            </IconButton>
          </Tooltip>

          <Tooltip title={t('chat.pinned')} arrow>
            <IconButton size="small" onClick={onShowPinnedMessages}>
              <PinIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={t('chat.audit')} arrow>
            <IconButton size="small" onClick={onShowAuditLog}>
              <HistoryIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {handleSearchResults && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ flex: 1 }}>{handleSearchResults}</Box>
          {searchActive && (
            <Button size="small" onClick={handleClearSearch}>
              {t('common.cancel')}
            </Button>
          )}
        </Box>
      )}

      <TypingIndicator />
    </Box>
  );
}
