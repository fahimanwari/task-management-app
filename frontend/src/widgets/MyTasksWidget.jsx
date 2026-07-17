import React from 'react';
import { Box, Typography, Chip, Avatar, Tooltip, LinearProgress } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useTranslation } from 'react-i18next';

const ST = {
  todo:        { color: '#6B7280', bg: '#F3F4F6', Icon: RadioButtonUncheckedIcon },
  in_progress: { color: '#2563EB', bg: '#EFF6FF', Icon: RadioButtonCheckedIcon  },
  done:        { color: '#16A34A', bg: '#F0FDF4', Icon: CheckCircleIcon          },
};
const PR = {
  high:   { color: '#DC2626', label: 'High'   },
  medium: { color: '#D97706', label: 'Med'    },
  low:    { color: '#16A34A', label: 'Low'    },
};

const relDate = (d) => {
  if (!d) return null;
  const date = new Date(d);
  const now = new Date();
  const diff = Math.ceil((date - now) / 86400000);
  const overdue = diff < 0;
  return { label: overdue ? `${Math.abs(diff)}d late` : diff === 0 ? 'Today' : `${diff}d`, overdue };
};

export default function MyTasksWidget({ data }) {
  const { t } = useTranslation();
  const tasks = data?.personal?.tasks || [];
  const done = tasks.filter(t => t.status === 'done').length;
  const progress = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;

  if (tasks.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <AssignmentIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">{t('tasks.empty')}</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Progress summary */}
      <Box sx={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        mb: 2, p: 1.5, borderRadius: 2,
        bgcolor: 'background.default', border: '1px solid', borderColor: 'divider',
      }}>
        <Box>
          <Typography variant="h6" fontWeight={800} color="primary.main">{tasks.length}</Typography>
          <Typography variant="caption" color="text.secondary">Total Tasks</Typography>
        </Box>
        <Box sx={{ flex: 1, mx: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="caption" color="text.secondary">Progress</Typography>
            <Typography variant="caption" fontWeight={700} color="success.main">{progress}%</Typography>
          </Box>
          <LinearProgress variant="determinate" value={progress}
            sx={{ height: 6, borderRadius: 3, '& .MuiLinearProgress-bar': { bgcolor: 'success.main' } }} />
        </Box>
        <Box>
          <Typography variant="h6" fontWeight={800} color="success.main">{done}</Typography>
          <Typography variant="caption" color="text.secondary">Done</Typography>
        </Box>
      </Box>

      {/* Task list */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {tasks.slice(0, 7).map(task => {
          const st = ST[task.status] || ST.todo;
          const pr = PR[task.priority] || PR.medium;
          const due = relDate(task.due_date || task.deadline);
          const StIcon = st.Icon;
          return (
            <Box key={task.id} sx={{
              display: 'flex', alignItems: 'center', gap: 1.5,
              p: 1.25, borderRadius: 2,
              border: '1px solid', borderColor: due?.overdue ? 'error.light' : 'divider',
              bgcolor: due?.overdue ? 'rgba(220,38,38,0.03)' : 'background.paper',
              transition: 'background 0.1s',
              '&:hover': { bgcolor: 'background.default' },
            }}>
              <StIcon sx={{ fontSize: 16, color: st.color, flexShrink: 0 }} />
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: pr.color, flexShrink: 0 }} />
              <Typography variant="body2" fontWeight={500} sx={{
                flex: 1, minWidth: 0,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                textDecoration: task.status === 'done' ? 'line-through' : 'none',
                color: task.status === 'done' ? 'text.disabled' : 'text.primary',
              }}>
                {task.title}
              </Typography>
              {due && (
                <Typography variant="caption"
                  sx={{ color: due.overdue ? 'error.main' : 'text.disabled', fontWeight: due.overdue ? 700 : 400, flexShrink: 0 }}>
                  {due.label}
                </Typography>
              )}
              {task.assignee && (
                <Tooltip title={task.assignee.username}>
                  <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: 'primary.main', flexShrink: 0 }}>
                    {task.assignee.username.charAt(0).toUpperCase()}
                  </Avatar>
                </Tooltip>
              )}
            </Box>
          );
        })}
        {tasks.length > 7 && (
          <Typography variant="caption" color="text.disabled" sx={{ textAlign: 'center', pt: 0.5 }}>
            + {tasks.length - 7} {t('common.more')}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
