import React from 'react';
import {
  Box,
  List,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Typography,
  Divider,
  Avatar,
  Chip,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PersonIcon from '@mui/icons-material/Person';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SIDEBAR_BG, SIDEBAR_TEXT, SIDEBAR_TEXT_MUTED } from '../theme';

const navGroups = [
  {
    key: 'main',
    items: [
      { labelKey: 'nav.dashboard', icon: <DashboardIcon fontSize="small" />, route: '/dashboard' },
      { labelKey: 'nav.notifications', icon: <NotificationsIcon fontSize="small" />, route: '/notifications' },
    ],
  },
  {
    key: 'management',
    items: [
      { labelKey: 'nav.projects', icon: <AssignmentIcon fontSize="small" />, route: '/projects' },
      { labelKey: 'nav.users', icon: <PeopleIcon fontSize="small" />, route: '/users', adminOnly: true },
    ],
  },
  {
    key: 'account',
    items: [
      { labelKey: 'nav.profile', icon: <PersonIcon fontSize="small" />, route: '/profile' },
    ],
  },
];

export default function Sidebar({ user }) {
  const { t } = useTranslation();
  const location = useLocation();
  const isSuperAdmin = user?.role === 'super_admin' || user?.username === 'su-admin';

  const displayName =
    user?.first_name && user?.last_name
      ? `${user.first_name} ${user.last_name}`
      : user?.username || t('common.profile');

  const initials = displayName.charAt(0).toUpperCase();

  const isActive = (route) => location.pathname === route || location.pathname.startsWith(route + '/');

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: SIDEBAR_BG,
        color: SIDEBAR_TEXT,
      }}
    >
      {/* Brand */}
      <Box sx={{ px: 2, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2.5,
            background: 'linear-gradient(135deg, #5E6AD2 0%, #8B5CF6 100%)',
            boxShadow: '0 4px 12px rgba(94,106,210,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TaskAltIcon sx={{ fontSize: 21, color: '#fff' }} />
        </Box>
        <Box>
          <Typography variant="subtitle2" fontWeight={700} lineHeight={1.2} color={SIDEBAR_TEXT}>
            {t('common.appName')}
          </Typography>
          <Typography variant="caption" color={SIDEBAR_TEXT_MUTED} lineHeight={1.2}>
            {t('common.appSubtitle')}
          </Typography>
        </Box>
      </Box>

      {/* User block */}
      {user && (
        <Box sx={{ px: 2, pb: 1.5 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'rgba(255,255,255,0.05)',
            }}
          >
            <Avatar
              src={user.avatar || undefined}
              sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: '0.875rem' }}
            >
              {initials}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" fontWeight={600} noWrap color={SIDEBAR_TEXT}>
                {displayName}
              </Typography>
              {isSuperAdmin && (
                <Chip
                  label="Admin"
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: '0.65rem',
                    bgcolor: 'rgba(94,106,210,0.3)',
                    color: SIDEBAR_TEXT,
                    mt: 0.25,
                  }}
                />
              )}
            </Box>
          </Box>
        </Box>
      )}

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', mx: 2 }} />

      {/* Navigation */}
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        {navGroups.map((group) => (
          <Box key={group.key} sx={{ mb: 1 }}>
            <Typography
              variant="caption"
              sx={{
                px: 2.5,
                py: 0.75,
                display: 'block',
                color: SIDEBAR_TEXT_MUTED,
                fontWeight: 600,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                fontSize: '0.65rem',
              }}
            >
              {t(`nav.${group.key}`)}
            </Typography>
            <List dense disablePadding>
              {group.items
                .filter((item) => !item.adminOnly || isSuperAdmin)
                .map((item) => (
                  <ListItemButton
                    key={item.route}
                    component={Link}
                    to={item.route}
                    selected={isActive(item.route)}
                    sx={{
                      py: 0.75,
                      color: SIDEBAR_TEXT_MUTED,
                      '&.Mui-selected': {
                        color: SIDEBAR_TEXT,
                        borderInlineStart: '3px solid',
                        borderColor: 'primary.main',
                      },
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' },
                      '& .MuiListItemIcon-root': { color: 'inherit', minWidth: 36 },
                    }}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText
                      primary={t(item.labelKey)}
                      primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: isActive(item.route) ? 600 : 400 }}
                    />
                  </ListItemButton>
                ))}
            </List>
          </Box>
        ))}
      </Box>

      {/* Theme/language toggles and logout intentionally removed from the
          sidebar footer — they already exist in the top header (user request:
          no duplicated controls) */}
    </Box>
  );
}
