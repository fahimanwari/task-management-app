import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  Button,
  Tabs,
  Tab,
  Box,
  Typography,
  CircularProgress,
  TextField,
  IconButton,
  Snackbar,
  Alert,
  Chip,
  Avatar,
  Paper,
  Tooltip,
  MenuItem,
  Select,
  Badge,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CommentIcon from '@mui/icons-material/Comment';
import HistoryIcon from '@mui/icons-material/History';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SendIcon from '@mui/icons-material/Send';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import EventIcon from '@mui/icons-material/Event';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../i18n/LanguageContext';

// ── Label maps (bilingual, colored) ─────────────────────────────────────────
const STATUS_CFG = {
  todo:        { fa: 'در انتظار',    en: 'To do',       color: 'default' },
  in_progress: { fa: 'در حال انجام', en: 'In progress', color: 'warning' },
  done:        { fa: 'انجام شده',    en: 'Done',        color: 'success' },
};
const PRIORITY_CFG = {
  low:    { fa: 'کم',    en: 'Low',    color: 'default' },
  medium: { fa: 'متوسط', en: 'Medium', color: 'info' },
  high:   { fa: 'زیاد',  en: 'High',   color: 'error' },
};
const ACTIVITY_CFG = {
  created:           { fa: 'تسک ایجاد شد',        en: 'Task created',       Icon: AddCircleOutlineIcon },
  edit:              { fa: 'تسک ویرایش شد',       en: 'Task edited',        Icon: EditOutlinedIcon },
  status_change:     { fa: 'وضعیت تغییر کرد',     en: 'Status changed',     Icon: SwapHorizIcon },
  assignment_change: { fa: 'مسئول تغییر کرد',     en: 'Assignee changed',   Icon: AssignmentIndOutlinedIcon },
  comment_add:       { fa: 'نظر اضافه شد',        en: 'Comment added',      Icon: CommentIcon },
  comment_delete:    { fa: 'نظر حذف شد',          en: 'Comment deleted',    Icon: DeleteOutlineIcon },
  attachment_add:    { fa: 'فایل پیوست شد',       en: 'File attached',      Icon: AttachFileIcon },
  attachment_delete: { fa: 'پیوست حذف شد',        en: 'Attachment deleted', Icon: DeleteOutlineIcon },
  delete:            { fa: 'تسک حذف شد',          en: 'Task deleted',       Icon: DeleteOutlineIcon },
};

const fmtBytes = (n) => {
  if (!n && n !== 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ p: 2 }}>{children}</Box> : null;
}

function EmptyState({ icon, text }) {
  return (
    <Box sx={{ py: 5, textAlign: 'center', color: 'text.disabled' }}>
      {icon}
      <Typography variant="body2" sx={{ mt: 1 }}>{text}</Typography>
    </Box>
  );
}

// One row of the meta grid in the details header
function MetaItem({ icon, label, value, valueColor }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
      <Box sx={{ color: 'text.disabled', display: 'flex' }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.2 }}>
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={600} noWrap component="div"
          sx={{ color: valueColor || 'text.primary' }}>
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

const TaskDetails = ({ open, onClose, taskId, canEdit, canComment, canAttach }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const fa = lang === 'fa';
  const { direction } = useLanguage();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [uploading, setUploading] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState(null);
  const [confirmDeleteAttachmentId, setConfirmDeleteAttachmentId] = useState(null);
  const user = JSON.parse(localStorage.getItem('user'));
  const isSuperAdmin = user?.role === 'super_admin' || user?.username === 'su-admin';

  const fmtDate = (d) => {
    if (!d) return fa ? 'تعیین نشده' : 'Not set';
    return new Date(d).toLocaleString(fa ? 'fa-IR' : undefined, {
      dateStyle: 'medium', timeStyle: 'short',
    });
  };
  const fmtDateOnly = (d) => {
    if (!d) return fa ? 'تعیین نشده' : 'Not set';
    return new Date(d).toLocaleDateString(fa ? 'fa-IR' : undefined, { dateStyle: 'medium' });
  };

  const isOverdue = task?.due_date && task.status !== 'done' && new Date(task.due_date) < new Date();

  const getBackendUrl = () => {
    if (import.meta.env.VITE_API_BASE_URL) return import.meta.env.VITE_API_BASE_URL;
    return `${window.location.protocol}//${window.location.hostname}:3002`;
  };

  const fetchList = (path) =>
    fetch(`/api/tasks/${taskId}/${path}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(async r => {
        if (!r.ok) return [];
        const data = await r.json();
        return Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
      })
      .catch(() => []);

  useEffect(() => {
    if (!open || !taskId) return;
    setLoading(true);
    setError(null);
    setTab(0);
    const token = localStorage.getItem('token');
    fetch(`/api/tasks/${taskId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async r => {
        if (r.status === 401) throw new Error(fa ? 'نشست شما منقضی شده است. لطفا دوباره وارد شوید.' : 'Session expired, please log in again.');
        if (r.status === 403) throw new Error(fa ? 'شما به این تسک دسترسی ندارید.' : 'You do not have access to this task.');
        const data = await r.json();
        if (!data || data.success === false) throw new Error(data?.message || (fa ? 'خطا در دریافت اطلاعات تسک' : 'Failed to load task'));
        setTask(data.data);
        return Promise.all([fetchList('comments'), fetchList('attachments'), fetchList('activities')]);
      })
      .then((lists) => {
        if (!lists) return;
        const [c, a, act] = lists;
        setComments(c);
        setAttachments(a);
        setActivity(act);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, taskId]);

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleStatusChange = async (newStatus) => {
    if (!task || newStatus === task.status) return;
    setStatusSaving(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok || data.success === false) throw new Error(data.message);
      setTask(prev => ({ ...prev, status: newStatus }));
      setActivity(await fetchList('activities'));
      setSnackbar({ open: true, message: fa ? 'وضعیت تغییر کرد' : 'Status updated', severity: 'success' });
      window.dispatchEvent(new CustomEvent('task:updated', { detail: { id: taskId, status: newStatus } }));
    } catch (e) {
      setSnackbar({ open: true, message: e.message || (fa ? 'خطا در تغییر وضعیت' : 'Failed to update status'), severity: 'error' });
    }
    setStatusSaving(false);
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    setUploading(true);
    const token = localStorage.getItem('token');
    fetch(`/api/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content: newComment }),
    })
      .then(async r => {
        const data = await r.json();
        if (!r.ok || data.success === false) throw new Error(data.message);
        setComments(await fetchList('comments'));
        setActivity(await fetchList('activities'));
        setNewComment('');
        setSnackbar({ open: true, message: fa ? 'نظر ثبت شد' : 'Comment added', severity: 'success' });
      })
      .catch((e) => setSnackbar({ open: true, message: e.message || (fa ? 'خطا در ثبت نظر' : 'Failed to add comment'), severity: 'error' }))
      .finally(() => setUploading(false));
  };

  const handleUploadAttachment = (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // allow re-selecting the same file
    if (!file) return;
    if (file.size === 0) {
      setSnackbar({ open: true, message: fa ? 'فایل انتخاب شده خالی است.' : 'Selected file is empty.', severity: 'error' });
      return;
    }
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    fetch(`/api/tasks/${taskId}/attachments`, {
      method: 'POST',
      body: formData,
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(async r => {
        const data = await r.json();
        if (!r.ok || data.success === false) throw new Error(data.message);
        setAttachments(await fetchList('attachments'));
        setActivity(await fetchList('activities'));
        setSnackbar({ open: true, message: fa ? 'فایل پیوست شد' : 'File attached', severity: 'success' });
      })
      .catch((err) => setSnackbar({ open: true, message: err.message || (fa ? 'خطا در آپلود فایل' : 'Upload failed'), severity: 'error' }))
      .finally(() => setUploading(false));
  };

  const handleFileDownload = async (attachment) => {
    try {
      const filename = attachment.url ? attachment.url.split('/').pop() : attachment.filename;
      if (!filename) throw new Error('no filename');
      const response = await fetch(`${getBackendUrl()}/api/file/${encodeURIComponent(filename)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.original_name || attachment.filename || filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      setSnackbar({ open: true, message: fa ? 'خطا در دانلود فایل' : 'Download failed', severity: 'error' });
    }
  };

  const handleConfirmDeleteComment = () => {
    if (!confirmDeleteCommentId) return;
    setUploading(true);
    fetch(`/api/tasks/${taskId}/comments/${confirmDeleteCommentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(r => r.json())
      .then((res) => {
        if (res.success) {
          setComments(prev => prev.filter(c => c.id !== confirmDeleteCommentId));
          setSnackbar({ open: true, message: fa ? 'نظر حذف شد' : 'Comment deleted', severity: 'success' });
        } else {
          setSnackbar({ open: true, message: res.message || (fa ? 'خطا در حذف نظر' : 'Delete failed'), severity: 'error' });
        }
      })
      .catch(() => setSnackbar({ open: true, message: fa ? 'خطا در حذف نظر' : 'Delete failed', severity: 'error' }))
      .finally(() => { setUploading(false); setConfirmDeleteCommentId(null); });
  };

  const handleConfirmDeleteAttachment = () => {
    if (!confirmDeleteAttachmentId) return;
    setUploading(true);
    fetch(`/api/tasks/${taskId}/attachments/${confirmDeleteAttachmentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(r => r.json())
      .then((res) => {
        if (res.success) {
          setAttachments(prev => prev.filter(a => a.id !== confirmDeleteAttachmentId));
          setSnackbar({ open: true, message: fa ? 'پیوست حذف شد' : 'Attachment deleted', severity: 'success' });
        } else {
          setSnackbar({ open: true, message: res.message || (fa ? 'خطا در حذف پیوست' : 'Delete failed'), severity: 'error' });
        }
      })
      .catch(() => setSnackbar({ open: true, message: fa ? 'خطا در حذف پیوست' : 'Delete failed', severity: 'error' }))
      .finally(() => { setUploading(false); setConfirmDeleteAttachmentId(null); });
  };

  const statusCfg = STATUS_CFG[task?.status] || STATUS_CFG.todo;
  const priorityCfg = PRIORITY_CFG[task?.priority] || PRIORITY_CFG.medium;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      fullScreen={fullScreen}
      PaperProps={{
        sx: {
          borderRadius: fullScreen ? 0 : 3,
          height: fullScreen ? '100%' : 'min(85vh, 760px)',
          overflow: 'hidden',
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" flex={1}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
            </Box>
            <Alert severity="error">{error}</Alert>
          </Box>
        ) : !task ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="warning">{t('taskDetails.notFound')}</Alert>
          </Box>
        ) : (
          <>
            {/* ── Header: title + chips ──────────────────────────────────── */}
            <Box sx={{ p: 2.5, pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                <Typography variant="h6" fontWeight={700} sx={{ flex: 1, lineHeight: 1.35, wordBreak: 'break-word' }}>
                  {task.title}
                </Typography>
                <IconButton onClick={onClose} size="small" sx={{ mt: -0.5 }}>
                  <CloseIcon />
                </IconButton>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                {canEdit ? (
                  <Select
                    size="small"
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    disabled={statusSaving}
                    sx={{ minWidth: 140, '& .MuiSelect-select': { py: 0.5, fontSize: '0.85rem', fontWeight: 600 } }}
                  >
                    {Object.entries(STATUS_CFG).map(([value, cfg]) => (
                      <MenuItem key={value} value={value}>{fa ? cfg.fa : cfg.en}</MenuItem>
                    ))}
                  </Select>
                ) : (
                  <Chip label={fa ? statusCfg.fa : statusCfg.en} size="small" color={statusCfg.color} />
                )}
                <Chip icon={<FlagOutlinedIcon />} label={fa ? priorityCfg.fa : priorityCfg.en}
                  size="small" color={priorityCfg.color} variant="outlined" />
                {isOverdue && (
                  <Chip label={fa ? 'سررسید گذشته' : 'Overdue'} size="small" color="error" />
                )}
              </Box>
            </Box>

            {/* ── Body: main column + meta sidebar (Trello-style) ────────── */}
            <Box sx={{
              flex: 1, overflow: 'hidden', minHeight: 0,
              display: 'flex', flexDirection: { xs: 'column', sm: 'row' },
            }}>
              {/* Meta sidebar */}
              <Box sx={{
                order: { xs: 1, sm: 2 },
                width: { xs: '100%', sm: 240 },
                flexShrink: 0,
                p: 2.5,
                bgcolor: 'background.default',
                borderInlineStart: { sm: '1px solid' },
                borderBottom: { xs: '1px solid', sm: 'none' },
                borderColor: { xs: 'divider', sm: 'divider' },
                display: 'flex',
                flexDirection: { xs: 'row', sm: 'column' },
                flexWrap: 'wrap',
                gap: 2.5,
                overflow: 'auto',
              }}>
                <MetaItem icon={<PersonOutlineIcon fontSize="small" />}
                  label={fa ? 'مسئول' : 'Assignee'}
                  value={task.assignee?.username || (fa ? 'تعیین نشده' : 'Unassigned')}
                  valueColor={!task.assignee ? 'text.disabled' : undefined} />
                <MetaItem icon={<PersonOutlineIcon fontSize="small" />}
                  label={fa ? 'ایجادکننده' : 'Created by'}
                  value={task.creator?.username || '—'} />
                <MetaItem icon={<EventIcon fontSize="small" />}
                  label={fa ? 'مهلت انجام' : 'Due date'}
                  value={task.due_date ? fmtDate(task.due_date) : fmtDateOnly(task.due_date)}
                  valueColor={isOverdue ? 'error.main' : (!task.due_date ? 'text.disabled' : undefined)} />
                <MetaItem icon={<AccessTimeIcon fontSize="small" />}
                  label={fa ? 'تاریخ ایجاد' : 'Created at'}
                  value={fmtDateOnly(task.created_at)} />
                {task.section?.name && (
                  <MetaItem icon={<FolderOutlinedIcon fontSize="small" />}
                    label={fa ? 'بخش' : 'Section'}
                    value={task.section.name} />
                )}
              </Box>

              {/* Main column */}
              <Box sx={{ order: { xs: 2, sm: 1 }, flex: 1, overflow: 'auto', minWidth: 0 }}>
              {/* Description */}
              <Box sx={{ px: 2.5, pt: 2, pb: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} component="div" sx={{ mb: 0.75 }}>
                  {fa ? 'توضیحات' : 'Description'}
                </Typography>
                <Paper elevation={0} sx={{
                  p: 1.5, bgcolor: 'background.default', borderRadius: 2,
                  border: '1px solid', borderColor: 'divider',
                }}>
                  <Typography variant="body2" sx={{
                    whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                    color: task.description ? 'text.primary' : 'text.disabled',
                  }}>
                    {task.description || (fa ? 'بدون توضیحات' : 'No description')}
                  </Typography>
                </Paper>
              </Box>

              {/* Tabs */}
              <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="fullWidth"
                sx={{ borderTop: 1, borderBottom: 1, borderColor: 'divider', minHeight: 44 }}>
                <Tab sx={{ minHeight: 44 }} icon={
                  <Badge badgeContent={comments.length} color="primary" max={99}>
                    <CommentIcon fontSize="small" />
                  </Badge>
                } iconPosition="start" label={t('taskDetails.comments')} />
                <Tab sx={{ minHeight: 44 }} icon={
                  <Badge badgeContent={attachments.length} color="primary" max={99}>
                    <AttachFileIcon fontSize="small" />
                  </Badge>
                } iconPosition="start" label={t('taskDetails.attachments')} />
                <Tab sx={{ minHeight: 44 }} icon={<HistoryIcon fontSize="small" />}
                  iconPosition="start" label={t('taskDetails.activity')} />
              </Tabs>

              {/* ── Comments ────────────────────────────────────────────── */}
              <TabPanel value={tab} index={0}>
                {canComment && (
                  <Box display="flex" gap={1} mb={2} alignItems="flex-end">
                    <TextField
                      placeholder={fa ? 'نظر خود را بنویسید… (Enter برای ارسال)' : 'Write a comment… (Enter to send)'}
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(); }
                      }}
                      fullWidth
                      size="small"
                      multiline
                      maxRows={4}
                      disabled={uploading}
                    />
                    <Tooltip title={t('taskDetails.send')}>
                      <span>
                        <IconButton color="primary" onClick={handleAddComment}
                          disabled={uploading || !newComment.trim()}>
                          <SendIcon sx={{ transform: direction === 'rtl' ? 'scaleX(-1)' : 'none' }} />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                )}
                {comments.length === 0 ? (
                  <EmptyState icon={<CommentIcon sx={{ fontSize: 40 }} />}
                    text={fa ? 'هنوز نظری ثبت نشده است' : 'No comments yet'} />
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {comments.map((c, idx) => {
                      const canDeleteThis = isSuperAdmin || String(c.user_id) === String(user?.id);
                      return (
                        <Paper key={c.id || `comment-${idx}`} elevation={0} sx={{
                          p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider',
                          bgcolor: 'background.paper',
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                            <Avatar sx={{ width: 26, height: 26, fontSize: '0.75rem', bgcolor: 'primary.light', color: 'text.primary' }}>
                              {(c.author_name || '?').charAt(0).toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" fontWeight={700} sx={{ flex: 1 }} noWrap>
                              {c.author_name || (fa ? 'کاربر ناشناس' : 'Unknown user')}
                            </Typography>
                            <Typography variant="caption" color="text.disabled">
                              {fmtDate(c.created_at)}
                            </Typography>
                            {canDeleteThis && canComment && (
                              <Tooltip title={t('dialog.delete')}>
                                <IconButton size="small" color="error"
                                  onClick={() => setConfirmDeleteCommentId(c.id)} disabled={uploading}>
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                            {c.content}
                          </Typography>
                        </Paper>
                      );
                    })}
                  </Box>
                )}
              </TabPanel>

              {/* ── Attachments ─────────────────────────────────────────── */}
              <TabPanel value={tab} index={1}>
                {canAttach && (
                  <Box mb={2}>
                    <Button variant="outlined" component="label"
                      startIcon={<AttachFileIcon />} disabled={uploading}>
                      {fa ? 'آپلود فایل' : 'Upload file'}
                      <input type="file" hidden onChange={handleUploadAttachment} />
                    </Button>
                    {uploading && <CircularProgress size={18} sx={{ mx: 1.5, verticalAlign: 'middle' }} />}
                  </Box>
                )}
                {attachments.length === 0 ? (
                  <EmptyState icon={<AttachFileIcon sx={{ fontSize: 40 }} />}
                    text={fa ? 'هنوز فایلی پیوست نشده است' : 'No attachments yet'} />
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {attachments.map((a, idx) => {
                      const canDeleteThis = isSuperAdmin || String(a.user_id) === String(user?.id);
                      return (
                        <Paper key={a.id || `attachment-${idx}`} elevation={0} sx={{
                          p: 1.25, borderRadius: 2, border: '1px solid', borderColor: 'divider',
                          display: 'flex', alignItems: 'center', gap: 1.25,
                        }}>
                          <Avatar variant="rounded" sx={{ width: 36, height: 36, bgcolor: 'primary.light' }}>
                            <InsertDriveFileOutlinedIcon fontSize="small" sx={{ color: 'primary.main' }} />
                          </Avatar>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {a.original_name || a.filename}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap component="div">
                              {[
                                a.user?.username && (fa ? `توسط ${a.user.username}` : `by ${a.user.username}`),
                                fmtDate(a.created_at),
                                a.file_size ? fmtBytes(a.file_size) : null,
                              ].filter(Boolean).join(' · ')}
                            </Typography>
                          </Box>
                          {a.url && (
                            <Tooltip title={fa ? 'دانلود' : 'Download'}>
                              <IconButton size="small" color="primary" onClick={() => handleFileDownload(a)}>
                                <DownloadIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {canDeleteThis && canAttach && (
                            <Tooltip title={t('dialog.delete')}>
                              <IconButton size="small" color="error"
                                onClick={() => setConfirmDeleteAttachmentId(a.id)} disabled={uploading}>
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Paper>
                      );
                    })}
                  </Box>
                )}
              </TabPanel>

              {/* ── Activity ────────────────────────────────────────────── */}
              <TabPanel value={tab} index={2}>
                {activity.length === 0 ? (
                  <EmptyState icon={<HistoryIcon sx={{ fontSize: 40 }} />}
                    text={fa ? 'تاریخچه‌ای ثبت نشده است' : 'No activity yet'} />
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                    {[...activity].reverse().map((act, idx) => {
                      const cfg = ACTIVITY_CFG[act.action] || { fa: act.action, en: act.action, Icon: HistoryIcon };
                      const { Icon } = cfg;
                      return (
                        <Box key={act.id || `activity-${idx}`} sx={{
                          display: 'flex', gap: 1.5, py: 1.25,
                          borderBottom: idx < activity.length - 1 ? '1px dashed' : 'none',
                          borderColor: 'divider',
                        }}>
                          <Avatar sx={{ width: 30, height: 30, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider' }}>
                            <Icon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          </Avatar>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600}>
                              {fa ? cfg.fa : cfg.en}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" component="div">
                              {[
                                act.user_name && (fa ? `توسط ${act.user_name}` : `by ${act.user_name}`),
                                fmtDate(act.created_at),
                              ].filter(Boolean).join(' · ')}
                            </Typography>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </TabPanel>
              </Box>
            </Box>
          </>
        )}

        {/* Confirm dialogs */}
        <Dialog open={!!confirmDeleteCommentId} onClose={() => setConfirmDeleteCommentId(null)}>
          <DialogTitle>{fa ? 'حذف نظر' : 'Delete comment'}</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {fa ? 'آیا از حذف این نظر مطمئن هستید؟ این عملیات قابل بازگشت نیست.' : 'Delete this comment? This cannot be undone.'}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmDeleteCommentId(null)} disabled={uploading}>{t('common.cancel')}</Button>
            <Button onClick={handleConfirmDeleteComment} color="error" disabled={uploading} autoFocus>{t('dialog.delete')}</Button>
          </DialogActions>
        </Dialog>
        <Dialog open={!!confirmDeleteAttachmentId} onClose={() => setConfirmDeleteAttachmentId(null)}>
          <DialogTitle>{fa ? 'حذف پیوست' : 'Delete attachment'}</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {fa ? 'آیا از حذف این پیوست مطمئن هستید؟ فایل از سرور نیز حذف می‌شود.' : 'Delete this attachment? The file will also be removed from the server.'}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmDeleteAttachmentId(null)} disabled={uploading}>{t('common.cancel')}</Button>
            <Button onClick={handleConfirmDeleteAttachment} color="error" disabled={uploading} autoFocus>{t('dialog.delete')}</Button>
          </DialogActions>
        </Dialog>

        <Snackbar open={snackbar.open} autoHideDuration={4000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}>
          <Alert onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity} sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </Dialog>
  );
};

export default TaskDetails;
