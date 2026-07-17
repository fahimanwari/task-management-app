import React, { useState, useEffect } from 'react';
import {
  AppBar, Toolbar, Typography, IconButton, Box,
  Avatar, Badge, Menu, MenuItem, ListItemIcon,
  Divider, Chip, Tooltip,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LogoutIcon from '@mui/icons-material/Logout';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { logout } from '../utils/auth';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../i18n/LanguageContext';
import { useSocket } from '../context/SocketContext';

export default function Header({
  title, user, navigate: navigateProp, onMenuClick,
  showMenu = true, actions = [],
}) {
  const { t } = useTranslation();
  const navigateHook = useNavigate();
  const navigate = navigateProp || navigateHook;
  const { toggleThemeMode, isDark } = useLanguage();
  const { socket } = useSocket();
  const [anchorEl, setAnchorEl] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  // Avatar can change while the app is open (profile upload) — keep it live
  // via the 'user:updated' event instead of waiting for a full page reload.
  const [avatarSrc, setAvatarSrc] = useState(user?.avatar || null);

  useEffect(() => { setAvatarSrc(user?.avatar || null); }, [user?.avatar]);
  useEffect(() => {
    const refresh = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        setAvatarSrc(stored.avatar || null);
      } catch { /* ignore */ }
    };
    window.addEventListener('user:updated', refresh);
    return () => window.removeEventListener('user:updated', refresh);
  }, []);

  // Live unread-notification badge: initial fetch + socket push updates
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    fetch('/api/dashboard/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => { if (data) setUnreadCount(data.unreadCount || 0); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleNew = () => setUnreadCount(c => c + 1);
    socket.on('notification:new', handleNew);
    return () => socket.off('notification:new', handleNew);
  }, [socket]);

  // Stay in sync when the notifications page marks items read
  useEffect(() => {
    const resetAll = () => setUnreadCount(0);
    const decrement = () => setUnreadCount(c => Math.max(0, c - 1));
    window.addEventListener('notifications:read-all', resetAll);
    window.addEventListener('notifications:read-one', decrement);
    return () => {
      window.removeEventListener('notifications:read-all', resetAll);
      window.removeEventListener('notifications:read-one', decrement);
    };
  }, []);

  const displayName =
    user?.first_name && user?.last_name
      ? `${user.first_name} ${user.last_name}`
      : user?.username || '';

  const initials = displayName ? displayName.charAt(0).toUpperCase() : '?';

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        bgcolor: 'background.paper',
        color: 'text.primary',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Toolbar sx={{ gap: 1, minHeight: { xs: 56, sm: 64 } }}>
        {showMenu && (
          <IconButton
            edge="start"
            onClick={onMenuClick}
            aria-label={t('header.openMenu')}
            sx={{ display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
        )}

        <Typography
          variant="h6"
          noWrap
          sx={{ fontWeight: 600, display: { xs: 'none', sm: 'block' }, minWidth: 0 }}
        >
          {title || t('common.appName')}
        </Typography>

        {/* Search bar — opens Command Palette on click */}
        <Box
          role="button"
          tabIndex={0}
          onClick={() => window.__openCommandPalette?.()}
          onKeyDown={(e) => e.key === 'Enter' && window.__openCommandPalette?.()}
          aria-label={t('header.searchPlaceholder')}
          sx={{
            flex: 1,
            maxWidth: 400,
            mx: { xs: 0, sm: 2 },
            display: 'flex',
            alignItems: 'center',
            bgcolor: 'background.default',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            px: 1.5,
            py: 0.625,
            cursor: 'pointer',
            transition: 'border-color 0.15s, box-shadow 0.15s',
            '&:hover': {
              borderColor: 'primary.main',
              boxShadow: '0 0 0 3px rgba(94,106,210,0.12)',
            },
            '&:focus-visible': {
              borderColor: 'primary.main',
              outline: 'none',
              boxShadow: '0 0 0 3px rgba(94,106,210,0.25)',
            },
          }}
        >
          <SearchIcon sx={{ color: 'text.disabled', fontSize: 18, mr: 1 }} />
          <Box
            sx={{
              flex: 1,
              fontSize: '0.8125rem',
              color: 'text.disabled',
              userSelect: 'none',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {t('header.searchPlaceholder')}
          </Box>
          <Chip
            label="Ctrl K"
            size="small"
            variant="outlined"
            sx={{
              fontSize: '0.6rem',
              height: 20,
              ml: 1,
              display: { xs: 'none', md: 'flex' },
              color: 'text.disabled',
              borderColor: 'divider',
            }}
          />
        </Box>

        <Box sx={{ flexGrow: 1, display: { sm: 'none' } }} />
        {actions}

        {/* Dark/Light mode toggle */}
        <Tooltip title={t('theme.toggle')}>
          <IconButton onClick={toggleThemeMode} size="small" color="inherit">
            {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>

        <LanguageSwitcher variant="light" />

        {/* Notifications */}
        <IconButton
          onClick={() => navigate('/notifications')}
          aria-label={t('nav.notifications')}
          size="small"
        >
          <Badge badgeContent={unreadCount} color="error">
            <NotificationsNoneIcon fontSize="small" />
          </Badge>
        </IconButton>

        {/* User avatar menu */}
        {user && (
          <>
            <Tooltip title={displayName}>
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ p: 0.5 }}>
                <Avatar
                  src={avatarSrc || undefined}
                  sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.8rem' }}
                >
                  {initials}
                </Avatar>
              </IconButton>
            </Tooltip>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{
                sx: { minWidth: 200, mt: 0.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' },
              }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography variant="subtitle2" fontWeight={700}>{displayName}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {user.email || user.username}
                </Typography>
              </Box>
              <Divider />
              <MenuItem
                onClick={() => { setAnchorEl(null); navigate('/profile'); }}
                sx={{ py: 1 }}
              >
                <ListItemIcon><PersonOutlineIcon fontSize="small" /></ListItemIcon>
                {t('nav.profile')}
              </MenuItem>
              <MenuItem
                onClick={() => { setAnchorEl(null); logout(navigate); }}
                sx={{ py: 1, color: 'error.main' }}
              >
                <ListItemIcon sx={{ color: 'error.main' }}>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                {t('common.logout')}
              </MenuItem>
            </Menu>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
