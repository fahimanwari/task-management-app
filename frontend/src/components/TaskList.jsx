import React, { useState } from 'react';
import {
  Box, Typography, Chip, Avatar, Tooltip, IconButton, Button,
  TextField, FormControl, InputLabel, Select, MenuItem,
  Paper, CircularProgress, Alert, Menu, Skeleton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import FlagIcon from '@mui/icons-material/Flag';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';
import TableRowsIcon from '@mui/icons-material/TableRows';
import FilterListIcon from '@mui/icons-material/FilterList';
import PropTypes from 'prop-types';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

/* ─── helpers ───
   bg colors are alpha-tinted from the base color so chips stay readable in
   BOTH light and dark themes (Linear-style). Labels are i18n keys resolved
   with t() at render time so the UI follows the selected language. */
const STATUS_CONFIG = {
  todo:        { labelKey: 'tasks.statusTodo',       color: '#6B7280', icon: <RadioButtonUncheckedIcon sx={{ fontSize: 14 }} /> },
  in_progress: { labelKey: 'tasks.statusInProgress', color: '#2563EB', icon: <RadioButtonCheckedIcon  sx={{ fontSize: 14 }} /> },
  done:        { labelKey: 'tasks.statusDone',       color: '#16A34A', icon: <CheckCircleIcon         sx={{ fontSize: 14 }} /> },
};

const PRIORITY_CONFIG = {
  low:    { labelKey: 'tasks.priorityLow',    color: '#16A34A' },
  medium: { labelKey: 'tasks.priorityMedium', color: '#D97706' },
  high:   { labelKey: 'tasks.priorityHigh',   color: '#DC2626' },
};
const tint = (color) => alpha(color, 0.12);

const formatDate = (d, lang) => {
  if (!d) return null;
  const locale = (lang || 'fa').startsWith('fa') ? 'fa-IR' : 'en-US';
  return new Date(d).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
};
const isOverdue = (d) => d && new Date(d) < new Date();

/* ─── TaskCard for Kanban ─── */
const TaskCard = ({ task, onEdit, onDelete, onStatusChange, canEdit, currentUser, isProjectAdmin, section, onOpen }) => {
  const { t, i18n } = useTranslation();
  const [menuAnchor, setMenuAnchor] = useState(null);
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
  const overdue = isOverdue(task.due_date) && task.status !== 'done';

  const canDeleteTask =
    canEdit &&
    (currentUser?.role === 'super_admin' ||
      currentUser?.username === 'su-admin' ||
      (isProjectAdmin && section && isProjectAdmin(section.project_id)) ||
      task.created_by === currentUser?.id);

  return (
    <Paper
      elevation={0}
      onClick={() => onOpen?.(task)}
      draggable={canEdit}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/task-id', task.id);
        e.dataTransfer.setData('text/task-status', task.status);
        e.dataTransfer.effectAllowed = 'move';
      }}
      sx={{
        p: 2, mb: 1.5, cursor: onOpen ? 'pointer' : 'default', borderRadius: 2,
        border: '1px solid', borderColor: 'divider',
        bgcolor: 'background.paper',
        transition: 'box-shadow 0.15s, transform 0.15s',
        '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.08)', transform: 'translateY(-1px)' },
        '&:active': canEdit ? { cursor: 'grabbing' } : undefined,
      }}
    >
      {/* Priority strip */}
      <Box sx={{ height: 3, bgcolor: priority.color, mx: -2, mt: -2, mb: 1.5, borderRadius: '8px 8px 0 0' }} />

      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="body2" fontWeight={600} sx={{ flex: 1, lineHeight: 1.4 }}>
          {task.title}
        </Typography>
        {canEdit && (
          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setMenuAnchor(e.currentTarget); }} sx={{ ml: 0.5, mt: -0.5 }}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      {task.description && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, lineHeight: 1.5,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {task.description}
        </Typography>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5 }}>
        <Chip
          label={t(priority.labelKey)}
          size="small"
          icon={<FlagIcon sx={{ fontSize: '12px !important' }} />}
          sx={{ bgcolor: tint(priority.color), color: priority.color, fontWeight: 600, height: 22, fontSize: '0.7rem' }}
        />
        {task.due_date && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
            <ScheduleIcon sx={{ fontSize: 13, color: overdue ? 'error.main' : 'text.disabled' }} />
            <Typography variant="caption" sx={{ color: overdue ? 'error.main' : 'text.secondary', fontWeight: overdue ? 600 : 400 }}>
              {formatDate(task.due_date, i18n.language)}
            </Typography>
          </Box>
        )}
        {task.assignee && (
          <Tooltip title={task.assignee.username}>
            <Avatar sx={{ width: 22, height: 22, fontSize: '0.65rem', bgcolor: 'primary.main' }}>
              {task.assignee.username.charAt(0).toUpperCase()}
            </Avatar>
          </Tooltip>
        )}
      </Box>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={() => { onEdit?.(task); setMenuAnchor(null); }}>
          <EditIcon sx={{ mr: 1, fontSize: 16 }} /> {t('common.edit')}
        </MenuItem>
        {['todo','in_progress','done'].map(s => (
          <MenuItem key={s} onClick={() => { onStatusChange?.(task.id, s); setMenuAnchor(null); }} disabled={task.status === s}>
            {STATUS_CONFIG[s].icon}
            <Box sx={{ mr: 1 }} />
            {t(STATUS_CONFIG[s].labelKey)}
          </MenuItem>
        ))}
        {canDeleteTask && (
          <MenuItem onClick={() => { onDelete?.(task.id); setMenuAnchor(null); }} sx={{ color: 'error.main' }}>
            <DeleteIcon sx={{ mr: 1, fontSize: 16 }} /> {t('common.delete')}
          </MenuItem>
        )}
      </Menu>
    </Paper>
  );
};

/* ─── KanbanColumn ─── */
const KanbanColumn = ({ statusKey, tasks, onEdit, onDelete, onStatusChange, canEdit, currentUser, isProjectAdmin, section, onOpen }) => {
  const { t } = useTranslation();
  const cfg = STATUS_CONFIG[statusKey];
  const [dragOver, setDragOver] = useState(false);
  return (
    <Box
      sx={{ flex: '1 1 0', minWidth: 260, maxWidth: 380 }}
      onDragOver={(e) => {
        if (!canEdit) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        setDragOver(false);
        if (!canEdit) return;
        e.preventDefault();
        const taskId = e.dataTransfer.getData('text/task-id');
        const fromStatus = e.dataTransfer.getData('text/task-status');
        if (taskId && fromStatus !== statusKey) onStatusChange?.(taskId, statusKey);
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, px: 0.5 }}>
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: cfg.color }} />
        <Typography variant="subtitle2" fontWeight={700} color="text.primary">{t(cfg.labelKey)}</Typography>
        <Chip label={tasks.length} size="small" sx={{ height: 20, fontSize: '0.7rem', bgcolor: tint(cfg.color), color: cfg.color, fontWeight: 700 }} />
      </Box>
      <Box sx={{
        minHeight: 120, borderRadius: 2, transition: 'background 0.15s',
        ...(dragOver && { bgcolor: tint(cfg.color), outline: '2px dashed', outlineColor: cfg.color, outlineOffset: -2 }),
      }}>
        {tasks.length === 0
          ? <Paper elevation={0} sx={{ p: 2, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: 2 }}>
              <Typography variant="caption" color="text.disabled">{t('tasks.columnEmpty')}</Typography>
            </Paper>
          : tasks.map(t => (
              <TaskCard key={t.id} task={t} onEdit={onEdit} onDelete={onDelete}
                onStatusChange={onStatusChange} canEdit={canEdit}
                currentUser={currentUser} isProjectAdmin={isProjectAdmin} section={section}
                onOpen={onOpen} />
            ))
        }
      </Box>
    </Box>
  );
};

/* ─── Main TaskList ─── */
const TaskList = ({
  tasks = [], onEdit, onDelete, onAssign, onStatusChange,
  users = [], canEdit = true, loading = false, error = '',
  onRowClick, currentUser, isProjectAdmin, section,
}) => {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState('kanban');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ status: '', priority: '', assigned_to: '', search: '' });
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  const handleFilter = (field) => (e) => setFilters(p => ({ ...p, [field]: e.target.value }));

  // Assignee filter options: prefer the users prop, otherwise derive from the
  // tasks themselves (the prop is only populated after the form opens)
  const assigneeOptions = users.length > 0
    ? users
    : [...new Map(
        tasks.filter(t => t.assigned_to && t.assignee)
          .map(t => [t.assigned_to, { id: t.assigned_to, username: t.assignee.username }])
      ).values()];

  const filtered = tasks.filter(t => {
    if (filters.status && t.status !== filters.status) return false;
    if (filters.priority && t.priority !== filters.priority) return false;
    if (filters.assigned_to) {
      if (filters.assigned_to === 'unassigned' && t.assigned_to != null) return false;
      if (filters.assigned_to !== 'unassigned' && String(t.assigned_to) !== String(filters.assigned_to)) return false;
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      return t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q);
    }
    return true;
  });

  const byStatus = {
    todo:        filtered.filter(t => t.status === 'todo'),
    in_progress: filtered.filter(t => t.status === 'in_progress'),
    done:        filtered.filter(t => t.status === 'done'),
  };

  const skeletons = Array(3).fill(0);

  return (
    <Box>
      {/* Toolbar */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <ToggleButtonGroup value={view} exclusive onChange={(_, v) => v && setView(v)} size="small">
          <ToggleButton value="kanban"><ViewKanbanIcon fontSize="small" sx={{ mr: 0.5 }} />{t('tasks.viewBoard')}</ToggleButton>
          <ToggleButton value="table"><TableRowsIcon fontSize="small" sx={{ mr: 0.5 }} />{t('tasks.viewList')}</ToggleButton>
        </ToggleButtonGroup>
        <Button size="small" startIcon={<FilterListIcon />} variant={showFilters ? 'contained' : 'outlined'}
          onClick={() => setShowFilters(p => !p)}>
          {t('tasks.filter')}
        </Button>
        <Typography variant="caption" color="text.secondary" sx={{ mr: 'auto' }}>
          {filtered.length} {t('tasks.taskCount')}
        </Typography>
      </Box>

      {/* Filters */}
      {showFilters && (
        <Paper elevation={0} sx={{ p: 2, mb: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <TextField label={t('tasks.search')} value={filters.search} onChange={handleFilter('search')} size="small" sx={{ minWidth: 180 }} />
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>{t('tasks.status')}</InputLabel>
              <Select value={filters.status} onChange={handleFilter('status')} label={t('tasks.status')}>
                <MenuItem value="">{t('tasks.all')}</MenuItem>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => <MenuItem key={k} value={k}>{t(v.labelKey)}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>{t('tasks.priority')}</InputLabel>
              <Select value={filters.priority} onChange={handleFilter('priority')} label={t('tasks.priority')}>
                <MenuItem value="">{t('tasks.all')}</MenuItem>
                {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <MenuItem key={k} value={k}>{t(v.labelKey)}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>{t('tasks.assignee')}</InputLabel>
              <Select value={filters.assigned_to} onChange={handleFilter('assigned_to')} label={t('tasks.assignee')}>
                <MenuItem value="">{t('tasks.all')}</MenuItem>
                <MenuItem value="unassigned">{t('tasks.unassigned')}</MenuItem>
                {assigneeOptions.map(u => (
                  <MenuItem key={u.id} value={u.id}>{u.display_name || u.username}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button size="small" variant="text" onClick={() => setFilters({ status: '', priority: '', assigned_to: '', search: '' })}>
              {t('tasks.clearFilters')}
            </Button>
          </Box>
        </Paper>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Loading skeleton */}
      {loading && (
        <Box sx={{ display: 'flex', gap: 2 }}>
          {skeletons.map((_, i) => (
            <Box key={i} sx={{ flex: 1 }}>
              <Skeleton variant="text" width="60%" height={28} sx={{ mb: 1 }} />
              {[1,2,3].map(j => <Skeleton key={j} variant="rounded" height={96} sx={{ mb: 1.5 }} />)}
            </Box>
          ))}
        </Box>
      )}

      {/* Kanban */}
      {!loading && view === 'kanban' && (
        <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1, alignItems: 'flex-start' }}>
          {Object.keys(byStatus).map(s => (
            <KanbanColumn key={s} statusKey={s} tasks={byStatus[s]}
              onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange}
              canEdit={canEdit} currentUser={currentUser}
              isProjectAdmin={isProjectAdmin} section={section}
              onOpen={onRowClick} />
          ))}
        </Box>
      )}

      {/* Table */}
      {!loading && view === 'table' && (
        <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'background.default' }}>
                  {[t('tasks.titleCol'), t('tasks.status'), t('tasks.priority'), t('tasks.assignedTo'), t('tasks.deadline'), t('tasks.creator'), t('common.actions')].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.8rem' }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.length === 0
                  ? <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>{t('tasks.empty')}</TableCell></TableRow>
                  : filtered.map((task, idx) => {
                      const st = STATUS_CONFIG[task.status] || STATUS_CONFIG.todo;
                      const pr = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
                      const overdue = isOverdue(task.due_date) && task.status !== 'done';
                      return (
                        <TableRow key={task.id} hover
                          onClick={onRowClick ? () => onRowClick(task) : undefined}
                          sx={{ cursor: onRowClick ? 'pointer' : 'default',
                            bgcolor: idx % 2 === 0 ? 'background.paper' : 'background.default' }}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>{task.title}</Typography>
                            {task.description && <Typography variant="caption" color="text.secondary"
                              sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                              {task.description}
                            </Typography>}
                          </TableCell>
                          <TableCell>
                            <Chip label={t(st.labelKey)} size="small" icon={st.icon}
                              sx={{ bgcolor: tint(st.color), color: st.color, fontWeight: 600, fontSize: '0.7rem' }} />
                          </TableCell>
                          <TableCell>
                            <Chip label={t(pr.labelKey)} size="small" icon={<FlagIcon sx={{ fontSize: '12px !important' }} />}
                              sx={{ bgcolor: tint(pr.color), color: pr.color, fontWeight: 600, fontSize: '0.7rem' }} />
                          </TableCell>
                          <TableCell>
                            {task.assignee
                              ? <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                  <Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem', bgcolor: 'primary.main' }}>
                                    {task.assignee.username.charAt(0).toUpperCase()}
                                  </Avatar>
                                  <Typography variant="caption">{task.assignee.username}</Typography>
                                </Box>
                              : <Typography variant="caption" color="text.disabled">{t('tasks.unassigned')}</Typography>}
                          </TableCell>
                          <TableCell>
                            {task.due_date
                              ? <Typography variant="caption" sx={{ color: overdue ? 'error.main' : 'text.secondary', fontWeight: overdue ? 600 : 400 }}>
                                  {formatDate(task.due_date, i18n.language)}
                                </Typography>
                              : <Typography variant="caption" color="text.disabled">—</Typography>}
                          </TableCell>
                          <TableCell>
                            {task.creator && <Typography variant="caption">{task.creator.username}</Typography>}
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            {canEdit && (
                              <Box sx={{ display: 'flex', gap: 0.25 }}>
                                <Tooltip title={t('common.edit')}><IconButton size="small" onClick={() => onEdit?.(task)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                                <Tooltip title={t('tasks.moreActions')}>
                                  <IconButton size="small" onClick={e => { setMenuAnchor(e.currentTarget); setSelectedTask(task); }}>
                                    <MoreVertIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Table context menu */}
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        {['todo','in_progress','done'].map(s => (
          <MenuItem key={s} onClick={() => { onStatusChange?.(selectedTask?.id, s); setMenuAnchor(null); }}
            disabled={selectedTask?.status === s}>
            {STATUS_CONFIG[s].icon}<Box sx={{ mr: 1 }} />{t(STATUS_CONFIG[s].labelKey)}
          </MenuItem>
        ))}
        <MenuItem
          disabled={!(canEdit && (currentUser?.role === 'super_admin' || currentUser?.username === 'su-admin' ||
            (isProjectAdmin && section && isProjectAdmin(section.project_id)) ||
            selectedTask?.created_by === currentUser?.id))}
          onClick={() => { onDelete?.(selectedTask?.id); setMenuAnchor(null); }}
          sx={{ color: 'error.main' }}>
          <DeleteIcon sx={{ mr: 1, fontSize: 16 }} /> {t('common.delete')}
        </MenuItem>
      </Menu>
    </Box>
  );
};

TaskList.propTypes = {
  tasks: PropTypes.array.isRequired,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  onAssign: PropTypes.func,
  onStatusChange: PropTypes.func,
  users: PropTypes.array,
  canEdit: PropTypes.bool,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onRowClick: PropTypes.func,
  currentUser: PropTypes.object,
  isProjectAdmin: PropTypes.func,
  section: PropTypes.object,
};

export default TaskList;
