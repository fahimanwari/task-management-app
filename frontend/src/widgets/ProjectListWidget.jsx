import React from 'react';
import { Box, Typography, Chip, LinearProgress, Avatar } from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const ACCENT = ['#5E6AD2','#2563EB','#16A34A','#D97706','#DC2626','#7C3AED','#0891B2'];
const accent = (n='') => { let h=0; for(let i=0;i<n.length;i++) h=n.charCodeAt(i)+((h<<5)-h); return ACCENT[Math.abs(h)%ACCENT.length]; };

export default function ProjectListWidget({ data }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const projects = data?.personal?.projects || [];

  if (projects.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <FolderIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">{t('projects.empty')}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {projects.slice(0, 6).map(p => {
        const color = accent(p.name);
        return (
          <Box key={p.id} onClick={() => navigate(`/projects/${p.id}/details`)}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1.5,
              p: 1.5, borderRadius: 2, cursor: 'pointer',
              border: '1px solid', borderColor: 'divider',
              bgcolor: 'background.paper',
              transition: 'all 0.15s',
              '&:hover': {
                borderColor: color,
                bgcolor: `${color}08`,
                transform: 'translateX(-2px)',
                boxShadow: `2px 0 0 ${color} inset`,
              },
            }}
          >
            {/* Color avatar */}
            <Avatar sx={{ width: 32, height: 32, bgcolor: `${color}18`, color, fontWeight: 800, fontSize: '0.8rem', flexShrink: 0 }}>
              {p.name.charAt(0).toUpperCase()}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700} noWrap>{p.name}</Typography>
              {p.description && (
                <Typography variant="caption" color="text.disabled" noWrap>{p.description}</Typography>
              )}
            </Box>
            {p.role && (
              <Chip label={p.role.replace('_',' ')} size="small"
                sx={{ fontSize: '0.6rem', height: 18, bgcolor: `${color}15`, color, fontWeight: 700, textTransform: 'capitalize' }} />
            )}
          </Box>
        );
      })}
      {projects.length > 6 && (
        <Typography variant="caption" color="primary.main"
          sx={{ textAlign: 'center', pt: 0.5, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
          onClick={() => navigate('/projects')}>
          + {projects.length - 6} {t('common.viewAll')}
        </Typography>
      )}
    </Box>
  );
}
