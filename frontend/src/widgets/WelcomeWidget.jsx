import React from 'react';
import { Box, Typography, Chip, Avatar, LinearProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PersonIcon from '@mui/icons-material/Person';

const ROLE_MAP = {
  super_admin:   { label: 'Super Admin', color: '#DC2626', bg: 'rgba(220,38,38,0.15)',   Icon: AdminPanelSettingsIcon },
  project_admin: { label: 'Project Admin', color: '#D97706', bg: 'rgba(217,119,6,0.15)', Icon: AdminPanelSettingsIcon },
  read_write:    { label: 'Editor', color: '#2563EB', bg: 'rgba(37,99,235,0.15)',         Icon: EditIcon },
  read_only:     { label: 'Viewer', color: '#6B7280', bg: 'rgba(107,114,128,0.15)',       Icon: VisibilityIcon },
  new_user:      { label: 'New User', color: '#7C3AED', bg: 'rgba(124,58,237,0.15)',      Icon: PersonIcon },
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return '🌅';
  if (h < 17) return '☀️';
  return '🌙';
};

export default function WelcomeWidget({ data }) {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const profile = data?.personal?.userProfile;
  const role = data?.personal?.userRole;
  const tasks = data?.personal?.tasks || [];
  const projects = data?.personal?.projects || [];

  const displayName = profile?.first_name && profile?.last_name
    ? `${profile.first_name} ${profile.last_name}`
    : user?.first_name && user?.last_name
    ? `${user.first_name} ${user.last_name}`
    : user?.username || 'User';

  const initials = displayName.charAt(0).toUpperCase();
  const roleInfo = ROLE_MAP[role] || ROLE_MAP.new_user;
  const RoleIcon = roleInfo.Icon;

  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const progress = tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0;

  return (
    <Box sx={{
      borderRadius: 3,
      background: 'linear-gradient(135deg, #1E1E2E 0%, #3D3D6B 50%, #5E6AD2 100%)',
      color: '#F1F5F9',
      p: 3,
      overflow: 'hidden',
      position: 'relative',
    }}>
      {/* Decorative circles */}
      <Box sx={{
        position: 'absolute', top: -20, right: -20,
        width: 120, height: 120, borderRadius: '50%',
        bgcolor: 'rgba(255,255,255,0.04)',
      }} />
      <Box sx={{
        position: 'absolute', bottom: -30, left: -10,
        width: 80, height: 80, borderRadius: '50%',
        bgcolor: 'rgba(255,255,255,0.03)',
      }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, position: 'relative' }}>
        <Avatar
          src={profile?.avatar || user?.avatar}
          sx={{
            width: 64, height: 64, fontSize: '1.5rem', fontWeight: 800,
            border: '3px solid rgba(255,255,255,0.2)',
            bgcolor: 'rgba(255,255,255,0.15)',
            flexShrink: 0,
          }}
        >
          {initials}
        </Avatar>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" sx={{ opacity: 0.65, letterSpacing: '0.06em', fontSize: '0.7rem' }}>
            {greeting()} {t('dashboard.welcome')}
          </Typography>
          <Typography variant="h5" fontWeight={800} sx={{ lineHeight: 1.2, mt: 0.25 }}>
            {displayName}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
            <Chip
              icon={<RoleIcon sx={{ fontSize: '0.75rem !important' }} />}
              label={roleInfo.label}
              size="small"
              sx={{
                bgcolor: roleInfo.bg, color: roleInfo.color,
                fontWeight: 700, fontSize: '0.7rem', height: 22,
                border: `1px solid ${roleInfo.color}30`,
                '& .MuiChip-icon': { color: roleInfo.color },
              }}
            />
            {profile?.department && (
              <Chip label={profile.department} size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.1)', color: '#F1F5F9', fontSize: '0.7rem', height: 22 }} />
            )}
            {profile?.position && (
              <Chip label={profile.position} size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#CBD5E1', fontSize: '0.7rem', height: 22 }} />
            )}
          </Box>
        </Box>

        {/* Stats */}
        <Box sx={{ textAlign: 'center', flexShrink: 0, display: { xs: 'none', md: 'flex' }, gap: 2 }}>
          <Box>
            <Typography variant="h4" fontWeight={800} sx={{ color: '#A5B4FC', lineHeight: 1 }}>
              {projects.length}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.65 }}>{t('dashboard.projects')}</Typography>
          </Box>
          <Box sx={{ width: 1, bgcolor: 'rgba(255,255,255,0.1)' }} />
          <Box>
            <Typography variant="h4" fontWeight={800} sx={{ color: '#86EFAC', lineHeight: 1 }}>
              {tasks.length}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.65 }}>{t('dashboard.myTasks')}</Typography>
          </Box>
        </Box>
      </Box>

      {/* Progress bar */}
      {tasks.length > 0 && (
        <Box sx={{ mt: 2.5, position: 'relative' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>Task Progress</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color: '#86EFAC' }}>
              {doneTasks}/{tasks.length} ({progress}%)
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{
              height: 6, borderRadius: 3,
              bgcolor: 'rgba(255,255,255,0.1)',
              '& .MuiLinearProgress-bar': { bgcolor: '#86EFAC', borderRadius: 3 },
            }}
          />
        </Box>
      )}
    </Box>
  );
}
