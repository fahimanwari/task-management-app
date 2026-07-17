import React from 'react';
import {
  Grid, Card, CardContent, CardActions,
  Typography, IconButton, Chip, Tooltip, Button, Box, Avatar,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArchiveIcon from '@mui/icons-material/Archive';
import UnarchiveIcon from '@mui/icons-material/Unarchive';
import ChatIcon from '@mui/icons-material/Chat';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { useTranslation } from 'react-i18next';
import { useMembership } from '../context/MembershipContext';

const ACCENT = ['#5E6AD2', '#16A34A', '#D97706', '#2563EB', '#DC2626', '#7C3AED', '#0891B2'];

const accent = (name = '') => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return ACCENT[Math.abs(h) % ACCENT.length];
};

const ROLE_COLORS = {
  project_admin: { bg: 'rgba(94,106,210,0.12)', color: '#5E6AD2' },
  admin:         { bg: 'rgba(94,106,210,0.12)', color: '#5E6AD2' },
  read_write:    { bg: 'rgba(22,163,74,0.12)',  color: '#16A34A' },
  read_only:     { bg: 'rgba(107,114,128,0.12)', color: '#6B7280' },
};

export default function ProjectList({
  projects = [],
  onEdit, onDelete, onArchive,
  onViewDetails, onManageSections, onGoToChat,
  projectMemberships = [],
}) {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = user?.role === 'super_admin' || user?.username === 'su-admin';
  const { isProjectAdmin } = useMembership();

  const filtered = projects.filter(
    p => !(p.name === 'fefef' && p.description === 'wegfregergerg')
  );

  if (filtered.length === 0) {
    return (
      <Box sx={{
        mt: 4, p: 6, textAlign: 'center', borderRadius: 3,
        border: '2px dashed', borderColor: 'divider', bgcolor: 'background.paper',
      }}>
        <FolderOpenIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
        <Typography variant="h6" color="text.secondary" gutterBottom>{t('projects.empty')}</Typography>
        <Typography variant="body2" color="text.disabled">{t('dashboard.emptyDesc')}</Typography>
      </Box>
    );
  }

  return (
    <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
      {filtered.map(project => {
        const membership = projectMemberships.find(m => m.id === project.id);
        const projectRole = membership?.role;
        const isAdmin = isSuperAdmin || projectRole === 'admin' || projectRole === 'project_admin';
        const canAccess = isSuperAdmin || !!projectRole;
        const color = accent(project.name);
        const roleStyle = ROLE_COLORS[projectRole] || { bg: 'rgba(107,114,128,0.1)', color: '#6B7280' };

        return (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={project.id}>
            <Card sx={{
              height: '100%', display: 'flex', flexDirection: 'column',
              overflow: 'hidden', position: 'relative',
              transition: 'transform 0.2s, box-shadow 0.2s',
              '&:hover': { transform: 'translateY(-3px)', boxShadow: `0 12px 28px rgba(0,0,0,0.12)` },
            }}>
              {/* Color strip */}
              <Box sx={{ height: 5, bgcolor: color, flexShrink: 0 }} />

              <CardContent sx={{ flexGrow: 1, pt: 2, pb: 1 }}>
                {/* Header row */}
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1 }}>
                  <Avatar sx={{
                    width: 40, height: 40, bgcolor: `${color}20`,
                    color, fontWeight: 800, fontSize: '1rem', flexShrink: 0,
                  }}>
                    {project.name.charAt(0).toUpperCase()}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle1" fontWeight={700} noWrap>
                      {project.name}
                    </Typography>
                    {projectRole && (
                      <Chip
                        label={projectRole.replace('_', ' ')}
                        size="small"
                        sx={{
                          height: 18, fontSize: '0.65rem', fontWeight: 700,
                          bgcolor: roleStyle.bg, color: roleStyle.color,
                          textTransform: 'capitalize', mt: 0.25,
                        }}
                      />
                    )}
                  </Box>
                  {project.archived && (
                    <Chip label={t('projects.archived')} size="small" color="warning" sx={{ fontSize: '0.65rem' }} />
                  )}
                </Box>

                {/* Description */}
                <Typography variant="body2" color="text.secondary" sx={{
                  minHeight: 36,
                  display: '-webkit-box', WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5,
                }}>
                  {project.description || t('projects.noDescription')}
                </Typography>

                {/* Meta */}
                <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                  <Typography variant="caption" color="text.disabled">
                    {new Date(project.created_at).toLocaleDateString()}
                  </Typography>
                </Box>
              </CardContent>

              {/* Actions */}
              <CardActions sx={{
                borderTop: '1px solid', borderColor: 'divider',
                px: 1.5, py: 1, justifyContent: 'flex-end', gap: 0.5,
              }}>
                {/* Chat — always show if has access */}
                {canAccess && (
                  <Tooltip title={t('projects.projectChat')}>
                    <IconButton size="small" color="primary" onClick={() => onGoToChat?.(project)}>
                      <ChatIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}

                {/* View Details / Manage Sections */}
                {isAdmin ? (
                  <>
                    <Tooltip title={t('projects.viewDetails')}>
                      <IconButton size="small" onClick={() => onViewDetails?.(project)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('projects.manageSections')}>
                      <IconButton size="small" onClick={() => onManageSections?.(project)}>
                        <AssignmentIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </>
                ) : canAccess ? (
                  <Button size="small" variant="text" onClick={() => onViewDetails?.(project)}>
                    {t('projects.mySections')}
                  </Button>
                ) : null}

                {/* Super admin actions */}
                {isSuperAdmin && (
                  <>
                    <Tooltip title={project.archived ? t('projects.unarchive') : t('projects.archive')}>
                      <IconButton size="small" onClick={() => onArchive?.(project)}>
                        {project.archived ? <UnarchiveIcon fontSize="small" /> : <ArchiveIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('projects.editProject')}>
                      <IconButton size="small" onClick={() => onEdit?.(project)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('projects.deleteProject')}>
                      <IconButton size="small" color="error" onClick={() => onDelete?.(project)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
              </CardActions>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}
