import React from 'react';
import { Box, Typography, Avatar, Chip } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import FolderIcon from '@mui/icons-material/Folder';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonIcon from '@mui/icons-material/Person';
import EditIcon from '@mui/icons-material/Edit';
import CommentIcon from '@mui/icons-material/Comment';
import TimelineIcon from '@mui/icons-material/Timeline';
import { useTranslation } from 'react-i18next';

const getIcon = (type = '') => {
  if (type.includes('complete') || type.includes('done')) return { Icon: CheckCircleIcon, color: '#16A34A' };
  if (type.includes('comment')) return { Icon: CommentIcon, color: '#2563EB' };
  if (type.includes('edit') || type.includes('update')) return { Icon: EditIcon, color: '#D97706' };
  if (type.includes('task')) return { Icon: AssignmentIcon, color: '#5E6AD2' };
  if (type.includes('project')) return { Icon: FolderIcon, color: '#7C3AED' };
  if (type.includes('user') || type.includes('assign')) return { Icon: PersonIcon, color: '#0891B2' };
  return { Icon: TimelineIcon, color: '#6B7280' };
};

const relTime = (d) => {
  if (!d) return '';
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
};

export default function ActivityWidget({ data }) {
  const { t } = useTranslation();
  const activities = data?.personal?.recentActivity || [];

  if (activities.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <TimelineIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">{t('common.noData')}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative' }}>
      {/* Vertical timeline line */}
      <Box sx={{
        position: 'absolute',
        left: 'auto', right: 15,
        top: 16, bottom: 0,
        width: 2,
        bgcolor: 'divider',
        zIndex: 0,
      }} />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {activities.slice(0, 8).map((act, i) => {
          const { Icon, color } = getIcon(act.type || '');
          const isLast = i === Math.min(activities.length, 8) - 1;
          return (
            <Box key={act.id || i} sx={{
              display: 'flex', gap: 1.5, position: 'relative', pb: isLast ? 0 : 2,
            }}>
              {/* Icon bubble */}
              <Box sx={{ flexShrink: 0, zIndex: 1, order: 2 }}>
                <Box sx={{
                  width: 32, height: 32, borderRadius: '50%',
                  bgcolor: `${color}15`,
                  border: `2px solid ${color}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon sx={{ fontSize: 14, color }} />
                </Box>
              </Box>

              {/* Content */}
              <Box sx={{ flex: 1, minWidth: 0, order: 1, pt: 0.5 }}>
                <Typography variant="body2" fontWeight={500} sx={{
                  lineHeight: 1.4, overflow: 'hidden',
                  textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {act.description || act.action || act.type}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.25 }}>
                  {act.user_name && (
                    <Typography variant="caption" color="text.disabled">
                      {act.user_name}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.disabled" sx={{ ml: 'auto' }}>
                    {relTime(act.created_at || act.timestamp)}
                  </Typography>
                </Box>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
