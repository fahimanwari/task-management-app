import React from 'react';
import { Box, Typography, ButtonBase, Chip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SearchIcon from '@mui/icons-material/Search';

const SHORTCUTS = [
  { labelKey: 'nav.dashboard',     route: '/dashboard',     Icon: DashboardIcon,         accent: '#5E6AD2', kbd: 'G D' },
  { labelKey: 'nav.projects',      route: '/projects',      Icon: AssignmentIcon,        accent: '#2563EB', kbd: 'G P' },
  { labelKey: 'nav.notifications', route: '/notifications', Icon: NotificationsNoneIcon, accent: '#D97706', kbd: 'G N' },
  { labelKey: 'nav.profile',       route: '/profile',       Icon: PersonOutlineIcon,     accent: '#16A34A', kbd: 'G U' },
  { labelKey: 'users.title',       route: '/users',         Icon: PeopleIcon,            accent: '#7C3AED', kbd: null  },
  { label: 'Search ⌘K',           action: 'palette',       Icon: SearchIcon,            accent: '#0891B2', kbd: '⌘K'  },
];

export default function ShortcutsWidget() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 1.5 }}>
      {SHORTCUTS.map(s => {
        const { Icon } = s;
        const label = s.label || t(s.labelKey);
        return (
          <ButtonBase
            key={s.route || s.action}
            onClick={() => s.action === 'palette' ? window.__openCommandPalette?.() : navigate(s.route)}
            sx={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 1, p: 2, borderRadius: 3,
              border: '1px solid', borderColor: 'divider',
              bgcolor: 'background.paper',
              position: 'relative', overflow: 'hidden',
              transition: 'all 0.15s',
              '&:hover': {
                borderColor: s.accent,
                bgcolor: `${s.accent}08`,
                transform: 'translateY(-2px)',
                boxShadow: `0 6px 20px ${s.accent}22`,
              },
            }}
          >
            {/* Top accent line on hover */}
            <Box sx={{
              position: 'absolute', top: 0, left: 0, right: 0, height: 2,
              bgcolor: s.accent, opacity: 0.6,
            }} />

            <Box sx={{
              width: 44, height: 44, borderRadius: 2,
              bgcolor: `${s.accent}14`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon sx={{ fontSize: 22, color: s.accent }} />
            </Box>

            <Typography variant="caption" fontWeight={600} color="text.primary"
              sx={{ lineHeight: 1.3, textAlign: 'center' }}>
              {label}
            </Typography>

            {s.kbd && (
              <Chip label={s.kbd} size="small" variant="outlined"
                sx={{
                  fontSize: '0.55rem', height: 16, px: 0.25,
                  color: 'text.disabled', borderColor: 'divider',
                }}
              />
            )}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
