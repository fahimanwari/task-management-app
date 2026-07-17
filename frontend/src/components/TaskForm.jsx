import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, FormControl, InputLabel, Select,
  MenuItem, Alert, Box, CircularProgress, Snackbar,
  Typography, Chip, Avatar, IconButton, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { AdapterDateFnsJalali } from '@mui/x-date-pickers/AdapterDateFnsJalali';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { faIR } from '@mui/x-date-pickers/locales';
import CloseIcon from '@mui/icons-material/Close';
import AddTaskIcon from '@mui/icons-material/AddTask';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FlagIcon from '@mui/icons-material/Flag';
import EventIcon from '@mui/icons-material/Event';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import { useTranslation } from 'react-i18next';

const PRIORITY_COLORS = { low: '#16A34A', medium: '#D97706', high: '#DC2626' };

const startOfDay = (d) => { const x = new Date(d); x.setHours(9, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

const TaskForm = ({ open, onClose, onSubmit, task = null, users = [], loading = false, userSectionAccessLevel = 'read_write' }) => {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [formData, setFormData] = useState({ title: '', description: '', priority: 'medium', deadline: null, assigned_to: '' });
  const [errors, setErrors] = useState({});
  const [networkError, setNetworkError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!task;

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'medium',
        // The API field is due_date (deadline kept for very old payloads)
        deadline: task.due_date ? new Date(task.due_date) : (task.deadline ? new Date(task.deadline) : null),
        assigned_to: task.assigned_to || '',
      });
    } else {
      setFormData({ title: '', description: '', priority: 'medium', deadline: null, assigned_to: '' });
    }
    setErrors({});
    setNetworkError('');
  }, [task, open]);

  const handleChange = (field) => (e) => {
    setFormData(p => ({ ...p, [field]: e.target.value }));
    if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
  };

  const validateForm = () => {
    const e = {};
    const title = formData.title.trim();
    if (!title) e.title = fa ? 'عنوان الزامی است' : 'Title is required';
    else if (title.length < 3) e.title = fa ? 'عنوان باید حداقل ۳ حرف باشد' : 'Title must be at least 3 characters';
    else if (title.length > 100) e.title = fa ? 'عنوان حداکثر ۱۰۰ حرف است' : 'Title must be at most 100 characters';
    if (formData.description && formData.description.trim().length > 1000) {
      e.description = fa ? 'توضیحات حداکثر ۱۰۰۰ حرف است' : 'Description must be at most 1000 characters';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setNetworkError('');
    setSubmitting(true);
    try {
      // Backend expects due_date — sending "deadline" was silently ignored,
      // so due dates never saved
      const { deadline, ...rest } = formData;
      await onSubmit({
        ...rest,
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        due_date: deadline ? deadline.toISOString() : null,
        assigned_to: formData.assigned_to || null,
      });
      handleClose();
    } catch (err) {
      setNetworkError(err.message || t('errors.createFailed'));
      setSnackbar({ open: true, message: err.message || t('errors.createFailed'), severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({ title: '', description: '', priority: 'medium', deadline: null, assigned_to: '' });
    setErrors({});
    onClose();
  };

  const canEdit = userSectionAccessLevel === 'read_write' || userSectionAccessLevel === 'admin';
  const busy = loading || submitting;

  // Quick due-date shortcuts (Asana-style)
  const quickDates = [
    { key: 'today',    label: fa ? 'امروز' : 'Today',      get: () => startOfDay(new Date()) },
    { key: 'tomorrow', label: fa ? 'فردا' : 'Tomorrow',    get: () => startOfDay(addDays(new Date(), 1)) },
    { key: 'week',     label: fa ? 'یک هفته بعد' : 'In a week', get: () => startOfDay(addDays(new Date(), 7)) },
    { key: 'none',     label: fa ? 'بدون مهلت' : 'No due date', get: () => null },
  ];
  const isSameDay = (a, b) => a && b &&
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const activeQuick = (q) => {
    if (q.key === 'none') return formData.deadline === null;
    return isSameDay(formData.deadline, q.get());
  };

  // Selected date shown in BOTH calendars below the field:
  //  fa: «پنجشنبه ۲۰ تیر ۱۴۰۵ — ساعت ۰۹:۰۰» + Gregorian short
  //  en: full Gregorian + Jalali short
  const fmtSelected = (d) => {
    if (!d) return null;
    const jalaliFull = d.toLocaleDateString('fa-IR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const jalaliShort = d.toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
    const gregorianFull = d.toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const gregorianShort = d.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
    const time = d.toLocaleTimeString(fa ? 'fa-IR' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    return fa
      ? `${jalaliFull} — ساعت ${time}  (${gregorianShort})`
      : `${gregorianFull}, ${time}  (${jalaliShort})`;
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth fullScreen={fullScreen}
      PaperProps={{ sx: { borderRadius: fullScreen ? 0 : 3 } }}>
      {/* Header */}
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1.5 }}>
        <Avatar sx={{ bgcolor: 'primary.light', width: 38, height: 38 }}>
          {isEdit
            ? <EditOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
            : <AddTaskIcon sx={{ color: 'primary.main', fontSize: 20 }} />}
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" fontWeight={700} lineHeight={1.3}>
            {isEdit ? (fa ? 'ویرایش تسک' : 'Edit task') : (fa ? 'ایجاد تسک جدید' : 'New task')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {isEdit
              ? (fa ? 'تغییرات را اعمال کنید و ذخیره را بزنید' : 'Make your changes and save')
              : (fa ? 'مشخصات تسک را وارد کنید' : 'Fill in the task details')}
          </Typography>
        </Box>
        <IconButton onClick={handleClose} size="small"><CloseIcon /></IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ bgcolor: 'background.paper' }}>
        {networkError && <Alert severity="error" sx={{ mb: 2 }}>{networkError}</Alert>}
        {canEdit ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 0.5 }}>
            <TextField
              fullWidth
              autoFocus
              label={t('tasks.titleCol') + ' *'}
              placeholder={fa ? 'مثلاً: آماده‌سازی گزارش ماهانه' : 'e.g. Prepare the monthly report'}
              value={formData.title}
              onChange={handleChange('title')}
              error={!!errors.title}
              helperText={errors.title}
              disabled={busy}
            />
            <TextField
              fullWidth
              label={t('sectionManagement.description')}
              placeholder={fa ? 'جزئیات بیشتر (اختیاری)' : 'More details (optional)'}
              value={formData.description}
              onChange={handleChange('description')}
              error={!!errors.description}
              helperText={errors.description}
              multiline
              rows={3}
              disabled={busy}
            />

            {/* Priority + Assignee side by side */}
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <FormControl fullWidth>
                <InputLabel>{t('tasks.priority')}</InputLabel>
                <Select value={formData.priority} onChange={handleChange('priority')}
                  label={t('tasks.priority')} disabled={busy}>
                  {['low', 'medium', 'high'].map(p => (
                    <MenuItem key={p} value={p}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FlagIcon sx={{ fontSize: 16, color: PRIORITY_COLORS[p] }} />
                        {t(`tasks.priority${p.charAt(0).toUpperCase() + p.slice(1)}`)}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth>
                <InputLabel>{t('tasks.assignee')}</InputLabel>
                <Select value={formData.assigned_to || ''} onChange={handleChange('assigned_to')}
                  label={t('tasks.assignee')} disabled={busy}>
                  <MenuItem value=""><em>{t('tasks.unassigned')}</em></MenuItem>
                  {users.map(u => (
                    <MenuItem key={u.id} value={u.id}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar sx={{ width: 22, height: 22, fontSize: '0.7rem', bgcolor: 'primary.main' }}>
                          {(u.display_name || u.username || '?').charAt(0).toUpperCase()}
                        </Avatar>
                        {u.display_name || u.username}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {/* Due date: quick chips + Jalali (fa) / Gregorian (en) calendar */}
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                <EventIcon sx={{ fontSize: 15 }} /> {t('tasks.deadline')}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.25 }}>
                {quickDates.map(q => (
                  <Chip
                    key={q.key}
                    label={q.label}
                    size="small"
                    variant={activeQuick(q) ? 'filled' : 'outlined'}
                    color={activeQuick(q) ? 'primary' : 'default'}
                    onClick={() => setFormData(p => ({ ...p, deadline: q.get() }))}
                    disabled={busy}
                    sx={{ fontWeight: 600 }}
                  />
                ))}
              </Box>
              <LocalizationProvider
                dateAdapter={fa ? AdapterDateFnsJalali : AdapterDateFns}
                localeText={fa ? faIR.components.MuiLocalizationProvider.defaultProps.localeText : undefined}
              >
                <DateTimePicker
                  value={formData.deadline}
                  onChange={d => setFormData(p => ({ ...p, deadline: d }))}
                  disabled={busy}
                  ampm={false}
                  slots={{ openPickerIcon: CalendarMonthRoundedIcon }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: 'small',
                      placeholder: fa ? 'انتخاب تاریخ و ساعت از تقویم' : 'Pick date & time',
                      helperText: formData.deadline
                        ? fmtSelected(formData.deadline)
                        : (fa ? 'اختیاری — می‌توانید خالی بگذارید' : 'Optional — leave empty for no due date'),
                      sx: {
                        '& .MuiPickersInputBase-root': {
                          borderRadius: 2,
                          bgcolor: 'background.default',
                        },
                        '& .MuiFormHelperText-root': {
                          fontWeight: 600,
                          color: 'primary.main',
                          mx: 0.5,
                        },
                      },
                    },
                    // Badge-style calendar button, visually separated from the
                    // date text (user feedback: icon needed changing + spacing)
                    openPickerButton: {
                      color: 'primary',
                      sx: {
                        bgcolor: 'primary.light',
                        borderRadius: 1.5,
                        p: 0.75,
                        mx: 0.25,
                        '&:hover': { bgcolor: 'primary.main', '& svg': { color: '#fff' } },
                      },
                    },
                    openPickerIcon: { sx: { fontSize: 20 } },
                    inputAdornment: { sx: { marginInlineStart: 2 } },
                    actionBar: { actions: ['clear', 'today', 'accept'] },
                  }}
                />
              </LocalizationProvider>
            </Box>

            {busy && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <CircularProgress size={22} />
              </Box>
            )}
          </Box>
        ) : (
          <Alert severity="info">
            {fa ? 'شما دسترسی لازم برای ایجاد یا ویرایش تسک در این بخش را ندارید.' : 'You do not have permission to create or edit tasks in this section.'}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={busy} color="inherit">
          {t('dialog.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={busy || !formData.title.trim() || !canEdit}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : (isEdit ? <EditOutlinedIcon /> : <AddTaskIcon />)}
          sx={{ px: 3, fontWeight: 700 }}
        >
          {isEdit ? (fa ? 'ذخیره تغییرات' : 'Save changes') : (fa ? 'ایجاد تسک' : 'Create task')}
        </Button>
      </DialogActions>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(p => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(p => ({ ...p, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Dialog>
  );
};

export default TaskForm;
