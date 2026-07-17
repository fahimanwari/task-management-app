import React from 'react';
import { Box, Typography, Avatar, Chip, ButtonBase } from '@mui/material';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CommentIcon from '@mui/icons-material/Comment';
import ScheduleIcon from '@mui/icons-material/Schedule';
import InfoIcon from '@mui/icons-material/Info';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const TYPE_CFG = {
  assignment: { Icon: AssignmentIcon, color: '#5E6AD2', label: 'Assigned' },
  comment:    { Icon: CommentIcon,    color: '#16A34A', label: 'Comment'  },
  deadline:   { Icon: ScheduleIcon,  color: '#DC2626', label: 'Deadline' },
  mention:    { Icon: InfoIcon,      color: '#2563EB', label: 'Mention'  },
};
const getType = (t = '') => TYPE_CFG[t.toLowerCase()] || { Icon: InfoIcon, color: '#6B7280', label: 'Info' };

const relTime = (d) => {
  if (!d) return '';
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
};

export default function NotificationsWidget({ data }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const notifications = data?.personal?.notifications || [];
  const unread = notifications.filter(n => !n.read).length;

  if (notifications.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <NotificationsNoneIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">{t('notifications.empty')}</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        {unread > 0 && (
          <Chip label={`${unread} new`} color="primary" size="small" sx={{ fontWeight: 700 }} />
        )}
        <Typography
          variant="caption" color="primary.main"
          sx={{ cursor: 'pointer', ml: 'auto', '&:hover': { textDecoration: 'underline' } }}
          onClick={() => navigate('/notifications')}
        >
          {t('common.viewAll')}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {notifications.slice(0, 6).map((n, i) => {
          const cfg = getType(n.type);
          const { Icon } = cfg;
          return (
            <Box key={n.id || i}
              onClick={() => navigate(n.link || '/notifications')}
              sx={{
              display: 'flex', alignItems: 'flex-start', gap: 1.25, p: 1.25,
              cursor: 'pointer',
              borderRadius: 2,
              border: '1px solid',
              borderColor: n.read ? 'divider' : `${cfg.color}30`,
              bgcolor: n.read ? 'background.paper' : `${cfg.color}06`,
              transition: 'background 0.15s',
              '&:hover': { bgcolor: 'background.default' },
            }}>
              <Avatar sx={{ width: 28, height: 28, bgcolor: `${cfg.color}18`, flexShrink: 0 }}>
                <Icon sx={{ fontSize: 14, color: cfg.color }} />
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2"
                  fontWeight={n.read ? 400 : 600}
                  sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.4 }}>
                  {(lang === 'fa' ? (n.message_fa || n.message) : n.message) || n.title || ''}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25 }}>
                  <Chip label={cfg.label} size="small"
                    sx={{ height: 16, fontSize: '0.58rem', bgcolor: `${cfg.color}12`, color: cfg.color, fontWeight: 700 }} />
                  <Typography variant="caption" color="text.disabled">{relTime(n.created_at)}</Typography>
                </Box>
              </Box>
              {!n.read && (
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.75, flexShrink: 0 }} />
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
