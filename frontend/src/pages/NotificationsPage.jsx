import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, List, ListItem, ListItemAvatar, ListItemText,
  Avatar, Chip, Button, CircularProgress, Alert, Divider, Tooltip, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, Switch, FormControlLabel,
  ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import MarkEmailUnreadIcon from '@mui/icons-material/MarkEmailUnread';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CommentIcon from '@mui/icons-material/Comment';
import ScheduleIcon from '@mui/icons-material/Schedule';
import InfoIcon from '@mui/icons-material/Info';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import RefreshIcon from '@mui/icons-material/Refresh';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useTranslation } from 'react-i18next';

const TYPE_KEYS = {
  assignment: { icon: <AssignmentIcon fontSize="small" />, color: '#5E6AD2', bg: '#EEF0FB', labelKey: 'tasks.assignee' },
  comment:    { icon: <CommentIcon    fontSize="small" />, color: '#16A34A', bg: '#F0FDF4', labelKey: 'taskDetails.comments' },
  deadline:   { icon: <ScheduleIcon  fontSize="small" />, color: '#D97706', bg: '#FFFBEB', labelKey: 'tasks.deadline' },
  mention:    { icon: <InfoIcon      fontSize="small" />, color: '#2563EB', bg: '#EFF6FF', labelKey: 'common.more' },
  other:      { icon: <InfoIcon      fontSize="small" />, color: '#6B7280', bg: '#F3F4F6', labelKey: 'common.noData' },
};

const PREF_LABELS = {
  assignment: { fa: 'واگذاری تسک‌ها و عضویت‌ها', en: 'Task assignments & memberships' },
  comment:    { fa: 'نظرات روی تسک‌های شما', en: 'Comments on your tasks' },
  deadline:   { fa: 'یادآوری مهلت‌ها', en: 'Deadline reminders' },
  mention:    { fa: 'نام‌بردن از شما (@)', en: 'Mentions (@you)' },
  other:      { fa: 'سایر فعالیت‌های پروژه', en: 'Other project activity' },
};

const relTime = (d, lang = 'en') => {
  if (!d) return '';
  const s = (new Date() - new Date(d)) / 1000;
  if (lang === 'fa') {
    if (s < 60) return 'لحظاتی پیش';
    if (s < 3600) return `${Math.floor(s / 60)} دقیقه پیش`;
    if (s < 86400) return `${Math.floor(s / 3600)} ساعت پیش`;
    return new Date(d).toLocaleDateString('fa-IR');
  }
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
};

export default function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  // Grouping keeps a busy inbox readable (esp. for super admin who receives
  // events from every project)
  const [groupBy, setGroupBy] = useState('project'); // project | actor | none
  const [unreadOnly, setUnreadOnly] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/dashboard/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(t('errors.fetchFailed'));
      const data = await res.json();
      setNotifications(data.notifications || data || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await fetch('/api/dashboard/notifications/read-all', {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(p => p.map(n => ({ ...n, read: true })));
      // Let the header badge reset without a page reload
      window.dispatchEvent(new Event('notifications:read-all'));
    } catch (_) {}
    setMarkingAll(false);
  };

  // Notification preferences dialog
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState(null);
  const [prefsSaving, setPrefsSaving] = useState(false);

  const openPrefs = async () => {
    setPrefsOpen(true);
    try {
      const res = await fetch('/api/profile/me/notification-prefs', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setPrefs(data.prefs);
    } catch (_) {}
  };

  const savePrefs = async () => {
    setPrefsSaving(true);
    try {
      await fetch('/api/profile/me/notification-prefs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ prefs }),
      });
      setPrefsOpen(false);
    } catch (_) {}
    setPrefsSaving(false);
  };

  // Click: mark as read and follow the notification's link
  const handleNotificationClick = async (n) => {
    if (!n.read) {
      try {
        await fetch(`/api/dashboard/notifications/${n.id}/read`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(p => p.map(x => x.id === n.id ? { ...x, read: true } : x));
        window.dispatchEvent(new Event('notifications:read-one'));
      } catch (_) {}
    }
    if (n.link) navigate(n.link);
  };

  return (
    <AppLayout title={t('notifications.title')} user={user} navigate={navigate}
      mobileOpen={mobileOpen} onMenuClick={() => setMobileOpen(p => !p)}>
      <BreadcrumbNav />

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="h5" fontWeight={700}>{t('notifications.title')}</Typography>
          {unreadCount > 0 && (
            <Chip label={`${unreadCount} ${lang === 'fa' ? 'جدید' : 'new'}`}
              color="primary" size="small" sx={{ fontWeight: 700 }} />
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title={lang === 'fa' ? 'تنظیمات اعلان‌ها' : 'Notification settings'}>
            <IconButton onClick={openPrefs}><SettingsIcon /></IconButton>
          </Tooltip>
          <Tooltip title={t('dashboard.refresh')}>
            <IconButton onClick={fetchNotifications} disabled={loading}><RefreshIcon /></IconButton>
          </Tooltip>
          {unreadCount > 0 && (
            <Button variant="outlined" size="small" startIcon={<DoneAllIcon />}
              onClick={handleMarkAllRead} disabled={markingAll}>
              {t('notifications.markAllRead')}
            </Button>
          )}
        </Box>
      </Box>

      {/* Group / filter bar */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <ToggleButtonGroup value={groupBy} exclusive size="small"
          onChange={(_, v) => v && setGroupBy(v)}>
          <ToggleButton value="project">
            <FolderOutlinedIcon fontSize="small" sx={{ mx: 0.5 }} />
            {lang === 'fa' ? 'بر اساس پروژه' : 'By project'}
          </ToggleButton>
          <ToggleButton value="actor">
            <PersonOutlineIcon fontSize="small" sx={{ mx: 0.5 }} />
            {lang === 'fa' ? 'بر اساس کاربر' : 'By user'}
          </ToggleButton>
          <ToggleButton value="none">
            {lang === 'fa' ? 'بدون گروه' : 'Flat'}
          </ToggleButton>
        </ToggleButtonGroup>
        <ToggleButton value="unread" size="small" selected={unreadOnly}
          onChange={() => setUnreadOnly(p => !p)}>
          <MarkEmailUnreadIcon fontSize="small" sx={{ mx: 0.5 }} />
          {lang === 'fa' ? 'فقط خوانده‌نشده' : 'Unread only'}
        </ToggleButton>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
      ) : (() => {
        const visible = unreadOnly ? notifications.filter(n => !n.read) : notifications;
        if (visible.length === 0) {
          return (
            <Paper elevation={0} sx={{ p: 8, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.paper' }}>
              <NotificationsNoneIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>{t('notifications.empty')}</Typography>
              <Typography variant="body2" color="text.disabled">
                {lang === 'fa' ? 'وقتی فعالیتی رخ دهد اینجا نمایش داده می‌شود' : 'Activities will appear here when they occur'}
              </Typography>
            </Paper>
          );
        }

        // Build groups, keeping the newest-first order inside each group
        const otherLabel = lang === 'fa' ? 'سایر' : 'Other';
        const systemLabel = lang === 'fa' ? 'سیستم' : 'System';
        const keyOf = (n) =>
          groupBy === 'project' ? (n.project_name || otherLabel)
          : groupBy === 'actor' ? (n.actor_username || systemLabel)
          : '';
        const groups = new Map();
        for (const n of visible) {
          const k = keyOf(n);
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k).push(n);
        }
        const GroupIcon = groupBy === 'actor' ? PersonOutlineIcon : FolderOutlinedIcon;

        const renderItem = (n, i, arr) => {
          const cfg = TYPE_KEYS[(n.type || '').toLowerCase()] || TYPE_KEYS.other;
          return (
            <React.Fragment key={n.id || i}>
              <ListItem alignItems="flex-start"
                onClick={() => handleNotificationClick(n)}
                sx={{
                  py: 1.5, px: 3,
                  cursor: n.link || !n.read ? 'pointer' : 'default',
                  bgcolor: n.read ? 'background.paper' : `${cfg.color}08`,
                  '&:hover': { bgcolor: 'background.default' },
                }}>
                <ListItemAvatar sx={{ minWidth: 52 }}>
                  <Avatar sx={{ bgcolor: cfg.bg, width: 38, height: 38 }}>
                    <Box sx={{ color: cfg.color, display: 'flex' }}>{cfg.icon}</Box>
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" fontWeight={n.read ? 400 : 700} sx={{ flex: 1 }}>
                        {(lang === 'fa' ? (n.message_fa || n.message) : n.message) || n.title || ''}
                      </Typography>
                      <Chip label={t(cfg.labelKey)} size="small"
                        sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 600, height: 20, fontSize: '0.68rem' }} />
                      {!n.read && <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />}
                    </Box>
                  }
                  secondary={
                    <Typography variant="caption" color="text.disabled" component="span">
                      {[
                        groupBy !== 'actor' && n.actor_username,
                        groupBy !== 'project' && n.project_name,
                        relTime(n.created_at, lang),
                      ].filter(Boolean).join(' · ')}
                    </Typography>
                  }
                />
              </ListItem>
              {i < arr.length - 1 && <Divider />}
            </React.Fragment>
          );
        };

        if (groupBy === 'none') {
          return (
            <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden', bgcolor: 'background.paper' }}>
              <List disablePadding>{visible.map((n, i) => renderItem(n, i, visible))}</List>
            </Paper>
          );
        }

        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[...groups.entries()].map(([groupName, items]) => {
              const groupUnread = items.filter(n => !n.read).length;
              return (
                <Paper key={groupName} elevation={0}
                  sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden', bgcolor: 'background.paper' }}>
                  <Box sx={{
                    display: 'flex', alignItems: 'center', gap: 1, px: 2.5, py: 1.25,
                    bgcolor: 'background.default', borderBottom: '1px solid', borderColor: 'divider',
                  }}>
                    <GroupIcon fontSize="small" sx={{ color: 'primary.main' }} />
                    <Typography variant="subtitle2" fontWeight={700} sx={{ flex: 1 }} noWrap>
                      {groupName}
                    </Typography>
                    {groupUnread > 0 && (
                      <Chip label={groupUnread} size="small" color="primary"
                        sx={{ height: 20, fontWeight: 700, fontSize: '0.7rem' }} />
                    )}
                    <Typography variant="caption" color="text.disabled">
                      {items.length} {lang === 'fa' ? 'اعلان' : 'items'}
                    </Typography>
                  </Box>
                  <List disablePadding>{items.map((n, i) => renderItem(n, i, items))}</List>
                </Paper>
              );
            })}
          </Box>
        );
      })()}

      {/* Notification preferences */}
      <Dialog open={prefsOpen} onClose={() => setPrefsOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{lang === 'fa' ? 'تنظیمات اعلان‌ها' : 'Notification settings'}</DialogTitle>
        <DialogContent dividers>
          {!prefs ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={28} /></Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {Object.keys(PREF_LABELS).map(type => (
                <FormControlLabel key={type}
                  control={
                    <Switch checked={prefs[type] !== false}
                      onChange={(e) => setPrefs(p => ({ ...p, [type]: e.target.checked }))} />
                  }
                  label={lang === 'fa' ? PREF_LABELS[type].fa : PREF_LABELS[type].en}
                />
              ))}
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                {lang === 'fa'
                  ? 'اعلان‌های غیرفعال‌شده ذخیره نمی‌شوند و قابل بازیابی نیستند'
                  : 'Disabled notifications are not stored and cannot be recovered'}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPrefsOpen(false)}>{lang === 'fa' ? 'انصراف' : 'Cancel'}</Button>
          <Button variant="contained" onClick={savePrefs} disabled={!prefs || prefsSaving}>
            {lang === 'fa' ? 'ذخیره' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </AppLayout>
  );
}
