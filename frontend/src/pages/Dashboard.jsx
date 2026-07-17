import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Box, Typography, Paper, Button, Alert, CircularProgress,
  Fab, Tooltip, Skeleton, IconButton, Chip,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import RefreshIcon from '@mui/icons-material/Refresh';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import WelcomeWidget from '../widgets/WelcomeWidget';
import SummaryCardsWidget from '../widgets/SummaryCardsWidget';
import MyTasksWidget from '../widgets/MyTasksWidget';
import ProjectListWidget from '../widgets/ProjectListWidget';
import ActivityWidget from '../widgets/ActivityWidget';
import NotificationsWidget from '../widgets/NotificationsWidget';
import ShortcutsWidget from '../widgets/ShortcutsWidget';
import { fetchWithAuth } from '../utils/auth';

/* ─── Widget card wrapper ─── */
const WidgetCard = ({ title, icon, children, minH = 200, noPad = false }) => (
  <Paper elevation={0} sx={{
    display: 'flex', flexDirection: 'column',
    borderRadius: 3, border: '1px solid', borderColor: 'divider',
    bgcolor: 'background.paper', overflow: 'hidden',
    transition: 'box-shadow 0.2s',
    '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.07)' },
  }}>
    {title && (
      <Box sx={{
        px: 2.5, py: 1.5,
        borderBottom: '1px solid', borderColor: 'divider',
        display: 'flex', alignItems: 'center', gap: 1,
        bgcolor: 'background.paper', flexShrink: 0,
      }}>
        {icon && <Box sx={{ color: 'primary.main', display: 'flex' }}>{icon}</Box>}
        <Typography variant="subtitle2" fontWeight={700}>{title}</Typography>
      </Box>
    )}
    <Box sx={{ flex: 1, p: noPad ? 0 : 2.5, minHeight: minH, overflow: 'auto' }}>
      {children}
    </Box>
  </Paper>
);

/* ─── Skeleton loader ─── */
const DashboardSkeleton = () => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
    <Skeleton variant="rounded" height={140} sx={{ borderRadius: 3 }} />
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 2 }}>
      {[1,2,3,4].map(i => <Skeleton key={i} variant="rounded" height={100} sx={{ borderRadius: 3 }} />)}
    </Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 2.5 }}>
      <Skeleton variant="rounded" height={320} sx={{ borderRadius: 3 }} />
      <Skeleton variant="rounded" height={320} sx={{ borderRadius: 3 }} />
    </Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 2.5 }}>
      <Skeleton variant="rounded" height={280} sx={{ borderRadius: 3 }} />
      <Skeleton variant="rounded" height={280} sx={{ borderRadius: 3 }} />
    </Box>
    <Skeleton variant="rounded" height={130} sx={{ borderRadius: 3 }} />
  </Box>
);

/* ─── Empty state ─── */
const EmptyState = ({ isSuperAdmin, t, navigate }) => (
  <Box sx={{
    textAlign: 'center', py: 8, px: 4,
    bgcolor: 'background.paper', borderRadius: 3,
    border: '1px dashed', borderColor: 'divider',
  }}>
    <DashboardIcon sx={{ fontSize: 64, color: 'primary.light', mb: 2 }} />
    <Typography variant="h5" fontWeight={700} gutterBottom>{t('dashboard.emptyTitle')}</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 4, maxWidth: 400, mx: 'auto' }}>
      {t('dashboard.emptyDesc')}
    </Typography>
    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
      {isSuperAdmin ? (
        <>
          <Button variant="contained" startIcon={<AssignmentIcon />} onClick={() => navigate('/projects')}>
            {t('dashboard.createProject')}
          </Button>
          <Button variant="outlined" startIcon={<PeopleIcon />} onClick={() => navigate('/users')}>
            {t('dashboard.manageUsers')}
          </Button>
        </>
      ) : (
        <Button variant="contained" onClick={() => navigate('/profile')}>
          {t('nav.profile')}
        </Button>
      )}
    </Box>
  </Box>
);

/* ─── Helper: is the dashboard truly empty? ─── */
function isDashboardEmpty(dashboardData, isSuperAdmin) {
  if (!dashboardData) return true;
  const { summary, personal } = dashboardData;
  if (!personal) return true;

  const hasProjects = (personal.projects?.length ?? 0) > 0;
  const hasTasks    = (personal.tasks?.length    ?? 0) > 0;
  const hasRole     = personal.userRole && personal.userRole !== 'new_user';
  const hasAccess   = (personal.accessSummary?.totalProjects ?? 0) > 0;

  // For super admin also check summary stats
  if (isSuperAdmin && summary) {
    const hasSummaryData = (
      parseInt(summary.totalProjects ?? '0') > 0 ||
      parseInt(summary.totalTasks    ?? '0') > 0 ||
      (summary.sectionsPerProject?.length ?? 0) > 0
    );
    return !hasProjects && !hasTasks && !hasSummaryData;
  }

  return !hasProjects && !hasTasks && !hasRole && !hasAccess;
}

/* ─── Main Dashboard ─── */
const Dashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Read user/token fresh on every render so stale closure is not an issue
  const getUserData = () => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  };
  const getToken = () => localStorage.getItem('token');

  const user = getUserData();
  const isSuperAdmin = user?.username === 'su-admin' || user?.role === 'super_admin';

  const [mobileOpen, setMobileOpen]     = useState(false);
  const [isLoading, setIsLoading]       = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError]               = useState('');
  const [refreshKey, setRefreshKey]     = useState(0);

  // Use a ref to prevent duplicate concurrent fetches.
  // IMPORTANT: Do NOT include isFetchingRef in useCallback deps —
  // that caused the React Strict Mode double-mount race condition.
  const isFetchingRef = useRef(false);
  const abortRef      = useRef(null);

  const fetchData = useCallback(async () => {
    // Guard: skip if already in flight
    if (isFetchingRef.current) return;

    const token = getToken();
    if (!token) {
      // No token — redirect to login
      navigate('/');
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    setError('');

    // Abort any previous in-flight request
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Use fetchWithAuth so expired tokens are automatically refreshed
      // (fetchWithAuth handles 401 → POST /api/auth/refresh-token → retry)
      const [summaryRes, personalRes] = await Promise.all([
        fetchWithAuth('/api/dashboard/summary', { signal: controller.signal }),
        fetchWithAuth('/api/dashboard/personal', { signal: controller.signal }),
      ]);

      // fetchWithAuth already redirects to '/' on session expiry — if we
      // reach here, the responses are valid (2xx or non-auth errors)
      let summary  = null;
      let personal = null;

      if (summaryRes.ok) {
        try { summary = await summaryRes.json(); } catch (_) {}
      } else {
        console.warn('[Dashboard] summary endpoint returned', summaryRes.status);
      }

      if (personalRes.ok) {
        try { personal = await personalRes.json(); } catch (_) {}
      } else {
        console.warn('[Dashboard] personal endpoint returned', personalRes.status);
        setError('Failed to load dashboard. Please refresh.');
      }

      setDashboardData({ summary, personal });

    } catch (err) {
      if (err.name === 'AbortError') return; // component unmounted — ignore
      if (err.message === 'Session expired') return; // fetchWithAuth already navigated away
      console.error('[Dashboard] fetch error:', err);
      setError(t('errors.fetchFailed') || 'Failed to load dashboard data. Please refresh.');
      setDashboardData({ summary: null, personal: null });
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]); // Only refreshKey triggers re-fetch — token is read fresh inside

  useEffect(() => {
    // Small delay handles React Strict Mode double-invoke without isMountedRef
    const timer = setTimeout(() => { fetchData(); }, 50);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
      // Reset the guard on cleanup so remount always fetches
      isFetchingRef.current = false;
    };
  }, [fetchData]);

  const handleRefresh = () => {
    isFetchingRef.current = false; // force reset so next fetch proceeds
    setRefreshKey(k => k + 1);
  };

  const isEmpty   = isDashboardEmpty(dashboardData, isSuperAdmin);
  const hasData   = !isLoading && dashboardData != null && !isEmpty;
  const showEmpty = !isLoading && (dashboardData == null || isEmpty) && !error;

  return (
    <AppLayout
      title={t('dashboard.title')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={() => setMobileOpen(p => !p)}
    >
      <BreadcrumbNav />

      {/* Refresh button row */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2, gap: 1, alignItems: 'center' }}>
        {dashboardData && (
          <Chip
            label={t('dashboard.title')}
            size="small"
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
        )}
        <Tooltip title={t('dashboard.refreshTooltip') || 'Refresh'}>
          <IconButton size="small" onClick={handleRefresh} disabled={isLoading}>
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}
          action={<Button size="small" onClick={handleRefresh}>Retry</Button>}>
          {error}
        </Alert>
      )}

      {/* Loading skeleton */}
      {isLoading && <DashboardSkeleton />}

      {/* True empty state */}
      {showEmpty && (
        <EmptyState isSuperAdmin={isSuperAdmin} t={t} navigate={navigate} />
      )}

      {/* ═══════════════════════════════════════
          MAIN DASHBOARD CONTENT — Static Grid
          ═══════════════════════════════════════ */}
      {hasData && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>

          {/* Row 1 — Welcome */}
          <WelcomeWidget data={dashboardData} />

          {/* Row 2 — Summary cards (super admin only) */}
          {isSuperAdmin && dashboardData.summary && (
            <SummaryCardsWidget data={dashboardData} />
          )}

          {/* Row 3 — My Tasks + Projects */}
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '7fr 5fr' },
            gap: 2.5,
            alignItems: 'start',
          }}>
            <WidgetCard title={t('dashboard.myTasks')} minH={300}>
              <MyTasksWidget data={dashboardData} />
            </WidgetCard>

            <WidgetCard title={t('dashboard.projects')} minH={300}>
              <ProjectListWidget data={dashboardData} />
            </WidgetCard>
          </Box>

          {/* Row 4 — Activity + Notifications */}
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '7fr 5fr' },
            gap: 2.5,
            alignItems: 'start',
          }}>
            <WidgetCard title={t('dashboard.activity')} minH={260}>
              <ActivityWidget data={dashboardData} />
            </WidgetCard>

            <WidgetCard title={t('dashboard.notifications')} minH={260}>
              <NotificationsWidget data={dashboardData} />
            </WidgetCard>
          </Box>

          {/* Row 5 — Shortcuts */}
          <WidgetCard title={t('dashboard.shortcuts')} minH={120}>
            <ShortcutsWidget />
          </WidgetCard>

        </Box>
      )}
    </AppLayout>
  );
};

export default Dashboard;
