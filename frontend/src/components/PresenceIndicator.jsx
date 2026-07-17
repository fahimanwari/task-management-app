import React from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { Avatar, Box, Tooltip, Badge, Typography, Chip } from '@mui/material';
import { useTranslation } from 'react-i18next';

const STATUS_COLORS = {
  online: 'success.main',
  away: 'warning.main',
  busy: 'error.main',
  offline: 'grey.500',
  active: 'success.main',
};

const STATUS_LABELS = {
  online: { fa: 'آنلاین', en: 'Online' },
  away: { fa: 'غایب', en: 'Away' },
  busy: { fa: 'مشغول', en: 'Busy' },
  offline: { fa: 'آفلاین', en: 'Offline' },
  active: { fa: 'فعال', en: 'Active' },
};

export default function PresenceIndicator() {
  const { i18n } = useTranslation();
  const lang = (i18n.language || 'fa').startsWith('fa') ? 'fa' : 'en';
  const isFa = lang === 'fa';
  const { projectId } = useParams();
  const { getProjectOnlineUsers } = useSocket();
  
  // Get project-specific online users
  const onlineUsers = getProjectOnlineUsers(projectId);

  if (!onlineUsers || onlineUsers.length === 0) return null;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
      <Typography variant="caption" color="primary" sx={{ fontWeight: 600 }}>
        {isFa ? 'اعضای آنلاین' : 'Online members'} ({onlineUsers.length}):
      </Typography>
      {onlineUsers.map((user) => (
        <Tooltip
          key={user.id}
          title={
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {user.first_name && user.last_name 
                  ? `${user.first_name} ${user.last_name}` 
                  : user.username}
              </Typography>
              <Chip
                label={STATUS_LABELS[user.status]?.[lang] || STATUS_LABELS.online[lang]}
                size="small"
                sx={{
                  backgroundColor: STATUS_COLORS[user.status] || 'grey.500',
                  color: 'white',
                  fontSize: '0.7rem',
                  mt: 0.5,
                }}
              />
            </Box>
          }
          arrow
        >
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            variant="dot"
            sx={{
              '& .MuiBadge-dot': {
                backgroundColor: STATUS_COLORS[user.status] || 'grey.500',
                width: 12,
                height: 12,
                border: '2px solid white',
              },
            }}
          >
            <Avatar
              src={user.avatar}
              alt={user.username}
              sx={{ width: 28, height: 28, fontSize: 13 }}
            >
              {user.username?.charAt(0)?.toUpperCase() || 'U'}
            </Avatar>
          </Badge>
        </Tooltip>
      ))}
    </Box>
  );
} 