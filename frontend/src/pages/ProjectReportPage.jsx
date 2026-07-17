import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, CircularProgress, Alert, Chip, LinearProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  ToggleButton, ToggleButtonGroup, IconButton, Tooltip, Avatar, Stack, Divider
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import PersonOffRoundedIcon from '@mui/icons-material/PersonOffRounded';
import FormatListBulletedRoundedIcon from '@mui/icons-material/FormatListBulletedRounded';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import UpcomingRoundedIcon from '@mui/icons-material/UpcomingRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useTranslation } from 'react-i18next';

const StatCard = ({ icon, label, value, color, sub }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2, flex: '1 1 150px', minWidth: 150, borderRadius: 3,
      border: '1px solid', borderColor: 'divider',
      display: 'flex', alignItems: 'center', gap: 1.5,
    }}
  >
    <Box sx={{
      width: 44, height: 44, borderRadius: 2, display: 'flex', alignItems: 'center',
      justifyContent: 'center', bgcolor: (t) => alpha(t.palette[color].main, 0.12),
      color: `${color}.main`, flexShrink: 0,
    }}>
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="h5" fontWeight={800} lineHeight={1.2}>{value}</Typography>
      <Typography variant="caption" color="text.secondary" noWrap display="block">{label}</Typography>
      {sub && <Typography variant="caption" color={`${color}.main`} fontWeight={600}>{sub}</Typography>}
    </Box>
  </Paper>
);

const ProgressCell = ({ value }) => {
  const { i18n } = useTranslation();
  const pct = (i18n.language || 'fa').startsWith('fa') ? '٪' : '%';
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 120 }}>
      <LinearProgress
        variant="determinate"
        value={value}
        color={value >= 80 ? 'success' : value >= 40 ? 'primary' : 'warning'}
        sx={{ flexGrow: 1, height: 8, borderRadius: 4 }}
      />
      <Typography variant="caption" fontWeight={700} sx={{ width: 34, textAlign: 'end' }}>
        {value}{pct}
      </Typography>
    </Box>
  );
};

const ProjectReportPage = () => {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const { projectId } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [days, setDays] = useState('30');
  const [mobileOpen, setMobileOpen] = useState(false);

  const fmtDate = (d) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleString(isFa ? 'fa-IR' : 'en-US', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
    } catch { return '—'; }
  };
  const fmtDay = (d) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString(isFa ? 'fa-IR' : 'en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
      });
    } catch { return '—'; }
  };

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = days === 'all' ? '' : `?days=${days}`;
      const res = await fetch(`/api/dashboard/projects/${projectId}/report${qs}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || (isFa ? 'خطا در دریافت گزارش' : 'Failed to load report'));
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, days]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const totals = report?.totals || {};

  return (
    <AppLayout
      title={report?.project?.name
        ? (isFa ? `گزارش «${report.project.name}»` : `Report: ${report.project.name}`)
        : (isFa ? 'گزارش پروژه' : 'Project report')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={() => setMobileOpen(!mobileOpen)}
    >
      <BreadcrumbNav projectName={report?.project?.name} />

      <Box sx={{ width: '100%', maxWidth: 1100, mx: 'auto', mt: 2, mb: 6 }}>
        {/* Header row */}
        <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <IconButton onClick={() => navigate(`/projects/${projectId}/details`)} size="small">
              <ArrowBackRoundedIcon sx={{ transform: isFa ? 'scaleX(-1)' : 'none' }} />
            </IconButton>
            <Avatar sx={{ bgcolor: (th) => alpha(th.palette.primary.main, 0.12), color: 'primary.main', width: 44, height: 44 }}>
              <AssessmentRoundedIcon />
            </Avatar>
            <Box sx={{ flexGrow: 1, minWidth: 200 }}>
              <Typography variant="h6" fontWeight={800}>
                {isFa ? 'گزارش پروژه' : 'Project report'} {report?.project?.name ? `«${report.project.name}»` : ''}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {isFa ? 'وضعیت تسک‌ها، عملکرد اعضا و پیشرفت بخش‌های روزانه' : 'Task status, member performance and daily section progress'}
              </Typography>
            </Box>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={days}
              onChange={(e, v) => v && setDays(v)}
            >
              <ToggleButton value="7">{isFa ? '۷ روز' : '7 days'}</ToggleButton>
              <ToggleButton value="30">{isFa ? '۳۰ روز' : '30 days'}</ToggleButton>
              <ToggleButton value="90">{isFa ? '۹۰ روز' : '90 days'}</ToggleButton>
              <ToggleButton value="all">{isFa ? 'همه' : 'All'}</ToggleButton>
            </ToggleButtonGroup>
            <Tooltip title={isFa ? 'به‌روزرسانی گزارش' : 'Refresh report'}>
              <IconButton onClick={fetchReport} color="primary"><RefreshRoundedIcon /></IconButton>
            </Tooltip>
          </Box>
        </Paper>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : report ? (
          <>
            {/* Stat cards */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
              <StatCard icon={<FormatListBulletedRoundedIcon />} label={isFa ? 'کل تسک‌ها' : 'Total tasks'} value={totals.total ?? 0} color="primary" />
              <StatCard icon={<TaskAltRoundedIcon />} label={isFa ? 'انجام‌شده' : 'Done'} value={totals.done ?? 0} color="success" sub={isFa ? `${totals.completion_rate ?? 0}٪ پیشرفت` : `${totals.completion_rate ?? 0}% complete`} />
              <StatCard icon={<PendingActionsRoundedIcon />} label={isFa ? 'در انتظار / باز' : 'Open'} value={(totals.todo ?? 0) + (totals.in_progress ?? 0)} color="info" />
              <StatCard icon={<WarningAmberRoundedIcon />} label={isFa ? 'عقب‌افتاده' : 'Overdue'} value={totals.overdue ?? 0} color="error" />
              <StatCard icon={<PersonOffRoundedIcon />} label={isFa ? 'بدون مسئول' : 'Unassigned'} value={totals.unassigned ?? 0} color="warning" />
            </Box>

            {/* Overall progress */}
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography fontWeight={700}>
                  {isFa
                    ? `پیشرفت کلی ${report.days ? `(${report.days} روز اخیر)` : '(کل دوره)'}`
                    : `Overall progress ${report.days ? `(last ${report.days} days)` : '(all time)'}`}
                </Typography>
                <Typography fontWeight={800} color="primary.main">{totals.completion_rate ?? 0}{isFa ? '٪' : '%'}</Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={totals.completion_rate ?? 0}
                sx={{ height: 12, borderRadius: 6 }}
                color={(totals.completion_rate ?? 0) >= 80 ? 'success' : 'primary'}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                {isFa
                  ? `${totals.done ?? 0} از ${totals.total ?? 0} تسک انجام شده — به‌روزرسانی: ${fmtDate(report.generatedAt)}`
                  : `${totals.done ?? 0} of ${totals.total ?? 0} tasks done — updated: ${fmtDate(report.generatedAt)}`}
              </Typography>
            </Paper>

            {/* Per-user table */}
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2.5, overflow: 'hidden' }}>
              <Box sx={{ p: 2, pb: 1 }}>
                <Typography fontWeight={700}>{isFa ? 'عملکرد اعضا — چه تسکی به چه کسی و در چه وضعیتی' : 'Member performance — who has what and in which state'}</Typography>
              </Box>
              {(report.perUser || []).length === 0 ? (
                <Alert severity="info" sx={{ m: 2 }}>{isFa ? 'در این بازه هیچ تسکی به کاربری واگذار نشده است.' : 'No tasks were assigned to anyone in this period.'}</Alert>
              ) : (
                <TableContainer sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{isFa ? 'کاربر' : 'User'}</TableCell>
                        <TableCell align="center">{isFa ? 'کل' : 'Total'}</TableCell>
                        <TableCell align="center">{isFa ? 'انجام‌شده' : 'Done'}</TableCell>
                        <TableCell align="center">{isFa ? 'باز' : 'Open'}</TableCell>
                        <TableCell align="center">{isFa ? 'عقب‌افتاده' : 'Overdue'}</TableCell>
                        <TableCell sx={{ minWidth: 140 }}>{isFa ? 'پیشرفت' : 'Progress'}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {report.perUser.map((u) => (
                        <TableRow key={u.user_id} hover>
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Avatar sx={{ width: 28, height: 28, fontSize: 13, bgcolor: 'primary.main' }}>
                                {(u.username || '?')[0].toUpperCase()}
                              </Avatar>
                              <Box>
                                <Typography variant="body2" fontWeight={600}>{u.username}</Typography>
                                {u.employee_id && (
                                  <Typography variant="caption" color="text.secondary">{u.employee_id}</Typography>
                                )}
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell align="center"><Typography fontWeight={700}>{u.total}</Typography></TableCell>
                          <TableCell align="center">
                            <Chip size="small" label={u.done} color="success" variant="outlined" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip size="small" label={u.open} color="info" variant="outlined" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip size="small" label={u.overdue} color={u.overdue > 0 ? 'error' : 'default'} variant={u.overdue > 0 ? 'filled' : 'outlined'} />
                          </TableCell>
                          <TableCell><ProgressCell value={u.completion_rate} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>

            {/* Per-section (daily) breakdown */}
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2.5, overflow: 'hidden' }}>
              <Box sx={{ p: 2, pb: 1 }}>
                <Typography fontWeight={700}>{isFa ? 'بخش‌های روزانه — جدیدترین اول' : 'Daily sections — newest first'}</Typography>
              </Box>
              {(report.perSection || []).length === 0 ? (
                <Alert severity="info" sx={{ m: 2 }}>{isFa ? 'در این بازه بخشی ایجاد نشده است.' : 'No sections were created in this period.'}</Alert>
              ) : (
                <Box>
                  {report.perSection.map((s, i) => {
                    const rate = s.total > 0 ? Math.round((s.done / s.total) * 100) : 0;
                    return (
                      <Box key={s.id}>
                        {i > 0 && <Divider />}
                        <Box
                          sx={{
                            px: 2, py: 1.25, display: 'flex', alignItems: 'center', gap: 2,
                            flexWrap: 'wrap', cursor: 'pointer',
                            '&:hover': { bgcolor: (th) => alpha(th.palette.primary.main, 0.04) },
                          }}
                          onClick={() => navigate(`/sections/${s.id}/tasks`)}
                        >
                          <Box sx={{ flexGrow: 1, minWidth: 160 }}>
                            <Typography variant="body2" fontWeight={600}>{s.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{fmtDay(s.created_at)}</Typography>
                          </Box>
                          <Typography variant="caption" color="text.secondary">
                            {isFa ? `${s.done} / ${s.total} تسک` : `${s.done} / ${s.total} tasks`}
                          </Typography>
                          {s.overdue > 0 && (
                            <Chip size="small" color="error" label={isFa ? `${s.overdue} عقب‌افتاده` : `${s.overdue} overdue`} />
                          )}
                          <Box sx={{ width: 160 }}><ProgressCell value={rate} /></Box>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Paper>

            {/* Overdue + upcoming side by side */}
            <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap' }}>
              <Paper elevation={0} sx={{ flex: '1 1 340px', borderRadius: 3, border: '1px solid', borderColor: 'divider', p: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <EventBusyRoundedIcon color="error" fontSize="small" />
                  <Typography fontWeight={700}>{isFa ? 'تسک‌های عقب‌افتاده' : 'Overdue tasks'}</Typography>
                </Stack>
                {(report.overdueTasks || []).length === 0 ? (
                  <Typography variant="body2" color="text.secondary">{isFa ? 'هیچ تسک عقب‌افتاده‌ای وجود ندارد 🎉' : 'No overdue tasks 🎉'}</Typography>
                ) : (
                  report.overdueTasks.map((tk) => (
                    <Box key={tk.id} sx={{ py: 1, borderBottom: '1px dashed', borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
                      <Typography variant="body2" fontWeight={600}>{tk.title}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {[tk.assignee || (isFa ? 'بدون مسئول' : 'Unassigned'), tk.section_name, fmtDate(tk.due_date)].join(' · ')}
                      </Typography>
                    </Box>
                  ))
                )}
              </Paper>
              <Paper elevation={0} sx={{ flex: '1 1 340px', borderRadius: 3, border: '1px solid', borderColor: 'divider', p: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <UpcomingRoundedIcon color="info" fontSize="small" />
                  <Typography fontWeight={700}>{isFa ? 'مهلت‌های ۴۸ ساعت آینده' : 'Due in the next 48 hours'}</Typography>
                </Stack>
                {(report.upcomingTasks || []).length === 0 ? (
                  <Typography variant="body2" color="text.secondary">{isFa ? 'در ۴۸ ساعت آینده مهلتی نزدیک نیست.' : 'Nothing is due in the next 48 hours.'}</Typography>
                ) : (
                  report.upcomingTasks.map((tk) => (
                    <Box key={tk.id} sx={{ py: 1, borderBottom: '1px dashed', borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
                      <Typography variant="body2" fontWeight={600}>{tk.title}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {[tk.assignee || (isFa ? 'بدون مسئول' : 'Unassigned'), tk.section_name, fmtDate(tk.due_date)].join(' · ')}
                      </Typography>
                    </Box>
                  ))
                )}
              </Paper>
            </Box>
          </>
        ) : null}
      </Box>
    </AppLayout>
  );
};

export default ProjectReportPage;
