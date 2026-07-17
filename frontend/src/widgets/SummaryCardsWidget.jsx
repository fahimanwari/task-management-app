import React from 'react';
import { Box, Typography, Paper, Skeleton } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import AssignmentIcon from '@mui/icons-material/Assignment';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { useTranslation } from 'react-i18next';

const CARDS = [
  { key: 'totalUsers',     labelKey: 'users.title',    Icon: PeopleIcon,     accent: '#5E6AD2', trend: '+12%' },
  { key: 'totalProjects',  labelKey: 'nav.projects',   Icon: AssignmentIcon, accent: '#2563EB', trend: '+3'   },
  { key: 'totalTasks',     labelKey: 'tasks.title',    Icon: TrendingUpIcon, accent: '#D97706', trend: '+18%' },
  { key: 'completedTasks', labelKey: 'dashboard.myTasks', Icon: TaskAltIcon, accent: '#16A34A', trend: '↑'   },
];

export default function SummaryCardsWidget({ data }) {
  const { t } = useTranslation();
  const summary = data?.summary;

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px,1fr))', gap: 2 }}>
      {CARDS.map(({ key, labelKey, Icon, accent, trend }) => {
        const value = summary ? (parseInt(summary[key]) || 0) : null;
        return (
          <Paper key={key} elevation={0} sx={{
            p: 2.5, borderRadius: 3,
            border: '1px solid', borderColor: 'divider',
            bgcolor: 'background.paper',
            position: 'relative', overflow: 'hidden',
            transition: 'transform 0.15s, box-shadow 0.15s',
            '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 8px 24px ${accent}20` },
          }}>
            {/* top accent line */}
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, bgcolor: accent }} />

            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
              <Box sx={{
                width: 42, height: 42, borderRadius: 2,
                bgcolor: `${accent}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon sx={{ fontSize: 22, color: accent }} />
              </Box>
              <Typography variant="caption" fontWeight={700}
                sx={{ color: '#16A34A', bgcolor: 'rgba(22,163,74,0.1)', px: 0.75, py: 0.25, borderRadius: 1 }}>
                {trend}
              </Typography>
            </Box>

            {value === null ? (
              <Skeleton variant="text" width="60%" height={40} />
            ) : (
              <Typography variant="h3" fontWeight={800} sx={{ color: accent, lineHeight: 1, mb: 0.25 }}>
                {value.toLocaleString()}
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary" fontWeight={500}>
              {t(labelKey)}
            </Typography>
          </Paper>
        );
      })}
    </Box>
  );
}
