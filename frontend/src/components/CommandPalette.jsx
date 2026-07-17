import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Dialog, Box, InputBase, List, ListItemButton, ListItemIcon,
  ListItemText, Typography, Chip, Divider, Paper,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

/* ─── Static action items ─── */
const STATIC_ACTIONS = [
  {
    id: 'nav-dashboard',
    group: 'navigation',
    labelKey: 'nav.dashboard',
    icon: <DashboardIcon fontSize="small" />,
    path: '/dashboard',
    shortcut: 'G D',
  },
  {
    id: 'nav-projects',
    group: 'navigation',
    labelKey: 'nav.projects',
    icon: <AssignmentIcon fontSize="small" />,
    path: '/projects',
    shortcut: 'G P',
  },
  {
    id: 'nav-notifications',
    group: 'navigation',
    labelKey: 'nav.notifications',
    icon: <NotificationsNoneIcon fontSize="small" />,
    path: '/notifications',
    shortcut: 'G N',
  },
  {
    id: 'nav-profile',
    group: 'navigation',
    labelKey: 'nav.profile',
    icon: <PersonOutlineIcon fontSize="small" />,
    path: '/profile',
    shortcut: 'G U',
  },
];

const RECENT_KEY = 'cmd_palette_recent';
const MAX_RECENT = 5;

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveRecent(item) {
  const prev = loadRecent().filter(r => r.id !== item.id);
  const next = [item, ...prev].slice(0, MAX_RECENT);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

/* ─── CommandPalette component ─── */
export default function CommandPalette({ open, onClose, projects = [] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [recentItems, setRecentItems] = useState([]);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  /* reset on open */
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setRecentItems(loadRecent());
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  /* build project actions dynamically */
  const projectActions = projects.slice(0, 20).map(p => ({
    id: `project-${p.id}`,
    group: 'projects',
    label: p.name,
    description: p.description || '',
    icon: <AssignmentIcon fontSize="small" />,
    path: `/projects/${p.id}/details`,
  }));

  /* combine all items */
  const allItems = [...STATIC_ACTIONS, ...projectActions];

  /* filter by query */
  const filtered = query.trim() === ''
    ? allItems
    : allItems.filter(item => {
        const label = item.label || t(item.labelKey || '') || '';
        return (
          label.toLowerCase().includes(query.toLowerCase()) ||
          (item.description || '').toLowerCase().includes(query.toLowerCase())
        );
      });

  /* group items */
  const groups = {};
  filtered.forEach(item => {
    const g = item.group || 'other';
    if (!groups[g]) groups[g] = [];
    groups[g].push(item);
  });

  /* flat list for keyboard nav */
  const flatItems = Object.values(groups).flat();

  const handleSelect = useCallback((item) => {
    const label = item.label || t(item.labelKey || '') || '';
    saveRecent({ id: item.id, label, icon: null, path: item.path });
    navigate(item.path);
    onClose();
  }, [navigate, onClose, t]);

  /* keyboard */
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems[activeIdx]) handleSelect(flatItems[activeIdx]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  /* reset active on query change */
  useEffect(() => { setActiveIdx(0); }, [query]);

  /* scroll active item into view */
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  const groupLabels = {
    navigation: t('commandPalette.navigation'),
    projects:   t('commandPalette.projects'),
    recent:     t('commandPalette.recent'),
    other:      t('commandPalette.other'),
  };

  /* render empty — recent items */
  const showRecent = query.trim() === '' && recentItems.length > 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: { xs: '95vw', sm: 600 },
          maxHeight: '70vh',
          borderRadius: 3,
          overflow: 'hidden',
          boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
          border: '1px solid',
          borderColor: 'divider',
        },
      }}
      BackdropProps={{
        sx: { backdropFilter: 'blur(4px)', bgcolor: 'rgba(0,0,0,0.4)' },
      }}
    >
      {/* Search input */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
          gap: 1.5,
        }}
      >
        <SearchIcon sx={{ color: 'text.secondary', flexShrink: 0 }} />
        <InputBase
          inputRef={inputRef}
          fullWidth
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('commandPalette.placeholder')}
          sx={{ fontSize: '1rem', '& input': { p: 0 } }}
          autoComplete="off"
        />
        <Chip
          label="ESC"
          size="small"
          variant="outlined"
          sx={{ fontSize: '0.65rem', height: 20, flexShrink: 0, cursor: 'pointer' }}
          onClick={onClose}
        />
      </Box>

      {/* Results */}
      <Box
        ref={listRef}
        sx={{ overflowY: 'auto', maxHeight: 'calc(70vh - 64px)' }}
      >
        {/* Recent items (no query) */}
        {showRecent && (
          <Box sx={{ px: 1, pt: 1 }}>
            <Typography variant="caption" sx={{ px: 1.5, color: 'text.disabled', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.65rem' }}>
              {groupLabels.recent}
            </Typography>
            <List dense disablePadding>
              {recentItems.map((item, i) => (
                <ListItemButton
                  key={item.id}
                  data-idx={i}
                  selected={activeIdx === i}
                  onClick={() => { navigate(item.path); onClose(); }}
                  sx={{ borderRadius: 2, mx: 0.5, mb: 0.25 }}
                >
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <AccessTimeIcon fontSize="small" sx={{ color: 'text.disabled' }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.875rem' }}
                  />
                  <ArrowForwardIosIcon sx={{ fontSize: 12, color: 'text.disabled' }} />
                </ListItemButton>
              ))}
            </List>
            <Divider sx={{ mt: 1 }} />
          </Box>
        )}

        {/* Grouped results */}
        {Object.entries(groups).map(([group, items]) => {
          const globalOffset = showRecent ? recentItems.length : 0;
          const groupStart = flatItems.indexOf(items[0]);
          return (
            <Box key={group} sx={{ px: 1, pt: 1 }}>
              <Typography
                variant="caption"
                sx={{
                  px: 1.5,
                  color: 'text.disabled',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  fontSize: '0.65rem',
                }}
              >
                {groupLabels[group] || group}
              </Typography>
              <List dense disablePadding>
                {items.map((item, i) => {
                  const absIdx = groupStart + i;
                  const label = item.label || t(item.labelKey || '') || '';
                  return (
                    <ListItemButton
                      key={item.id}
                      data-idx={absIdx}
                      selected={activeIdx === absIdx}
                      onClick={() => handleSelect(item)}
                      sx={{ borderRadius: 2, mx: 0.5, mb: 0.25 }}
                    >
                      <ListItemIcon sx={{ minWidth: 32, color: activeIdx === absIdx ? 'primary.main' : 'text.secondary' }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={label}
                        secondary={item.description || undefined}
                        primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: activeIdx === absIdx ? 600 : 400 }}
                        secondaryTypographyProps={{ fontSize: '0.75rem', noWrap: true }}
                      />
                      {item.shortcut && (
                        <Box sx={{ display: 'flex', gap: 0.5, ml: 1 }}>
                          {item.shortcut.split(' ').map(k => (
                            <Chip
                              key={k}
                              label={k}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: '0.6rem', height: 18, px: 0.25, minWidth: 0 }}
                            />
                          ))}
                        </Box>
                      )}
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>
          );
        })}

        {/* No results */}
        {flatItems.length === 0 && (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <SearchIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
            <Typography color="text.secondary" variant="body2">
              {t('commandPalette.noResults')}
            </Typography>
          </Box>
        )}

        {/* Footer hint */}
        <Box
          sx={{
            px: 2, py: 1, borderTop: '1px solid', borderColor: 'divider',
            display: 'flex', gap: 2, bgcolor: 'background.default',
          }}
        >
          {[
            { keys: ['↑', '↓'], label: t('commandPalette.navigate') },
            { keys: ['↵'],       label: t('commandPalette.select') },
            { keys: ['ESC'],     label: t('commandPalette.dismiss') },
          ].map(({ keys, label }) => (
            <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {keys.map(k => (
                <Chip key={k} label={k} size="small" variant="outlined"
                  sx={{ fontSize: '0.6rem', height: 18, minWidth: 0 }} />
              ))}
              <Typography variant="caption" color="text.disabled">{label}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Dialog>
  );
}
