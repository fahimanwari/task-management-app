import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, Typography, Button, CircularProgress, Alert, Paper, Grid, Chip, Divider,
  Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem,
  FormControl, InputLabel, Tooltip, Snackbar, IconButton
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import PeopleIcon from '@mui/icons-material/People';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import VpnKeyRoundedIcon from '@mui/icons-material/VpnKeyRounded';
import { useMembership } from '../context/MembershipContext';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useTranslation } from 'react-i18next';

const ProjectDetailsPage = () => {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const user = JSON.parse(localStorage.getItem('user'));
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Move ALL useState hooks to the top, before any conditional logic
  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [projectError, setProjectError] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [projectAdmins, setProjectAdmins] = useState([]);
  const [projectAdminsLoading, setProjectAdminsLoading] = useState(false);
  const [projectAdminsError, setProjectAdminsError] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [availableUsersLoading, setAvailableUsersLoading] = useState(false);
  const [addAdminDialogOpen, setAddAdminDialogOpen] = useState(false);
  const [removeAdminDialogOpen, setRemoveAdminDialogOpen] = useState(false);
  const [selectedUserForAdd, setSelectedUserForAdd] = useState('');
  const [selectedAdminForRemove, setSelectedAdminForRemove] = useState(null);
  const [addAdminLoading, setAddAdminLoading] = useState(false);
  const [removeAdminLoading, setRemoveAdminLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [hasAccess, setHasAccess] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [mySections, setMySections] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Project-level member access (applies to ALL sections, current + future)
  const [memberAccess, setMemberAccess] = useState([]);
  const [memberAccessLoading, setMemberAccessLoading] = useState(false);
  const [memberAccessError, setMemberAccessError] = useState('');
  const [eligibleMembers, setEligibleMembers] = useState([]);
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [selectedMemberForAdd, setSelectedMemberForAdd] = useState('');
  const [selectedMemberLevel, setSelectedMemberLevel] = useState('read_write');
  const [memberActionLoading, setMemberActionLoading] = useState(false);

  // Get membership context
  const { isProjectAdmin, sectionMemberships, loading: membershipLoading } = useMembership();

  // Check if user is Super Admin
  const isSuperAdmin = () => {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.username === 'su-admin';
    } catch {
      return false;
    }
  };

  // Fetch project details
  useEffect(() => {
    setProjectLoading(true);
    setProjectError('');
    fetch(`/api/projects/${id}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data && !data.message) setProject(data);
        else setProjectError(data.message || t('errors.fetchFailed'));
      })
      .catch(() => setProjectError(t('errors.fetchFailed')))
      .finally(() => setProjectLoading(false));
  }, [id]);

  // Fetch project admins
  const fetchProjectAdmins = async () => {
    if (!isSuperAdmin()) return;
    
    setProjectAdminsLoading(true);
    setProjectAdminsError('');
    try {
      const res = await fetch(`/api/projects/${id}/members`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.fetchFailed'));
      
      // Backend returns the member list in `data.data`
      setProjectAdmins(data.data || []);
    } catch (err) {
      setProjectAdminsError(err.message);
    } finally {
      setProjectAdminsLoading(false);
    }
  };

  // Fetch available users
  const fetchAvailableUsers = async () => {
    if (!isSuperAdmin()) return;
    
    setAvailableUsersLoading(true);
    try {
      const res = await fetch('/api/users/all', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.fetchFailed'));
      
      // Get current project admin IDs to exclude them
      const currentAdminIds = projectAdmins.map(admin => admin.user_id);
      
      // Filter out Super Admin and current project admins from the list
      const filteredUsers = (data.users || []).filter(user => 
        user.username !== 'su-admin' && !currentAdminIds.includes(user.id)
      );
      setAvailableUsers(filteredUsers);
    } catch (err) {
      console.error('Error fetching available users:', err);
    } finally {
      setAvailableUsersLoading(false);
    }
  };

  // Handle add project admin
  const handleAddProjectAdmin = async () => {
    if (!selectedUserForAdd) return;
    
    setAddAdminLoading(true);
    setFormError('');
    try {
      const res = await fetch(`/api/projects/${id}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ userId: selectedUserForAdd, role: 'admin' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.createFailed'));

      setFormSuccess(isFa
        ? `مدیر پروژه ${data.data?.username || ''} اضافه شد`
        : `Project admin ${data.data?.username || ''} added`);
      setAddAdminDialogOpen(false);
      setSelectedUserForAdd('');
      fetchProjectAdmins();
      fetchAvailableUsers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setAddAdminLoading(false);
    }
  };

  // Handle remove project admin
  const handleRemoveProjectAdmin = async () => {
    if (!selectedAdminForRemove) return;
    
    setRemoveAdminLoading(true);
    setFormError('');
    try {
      // Use user_id instead of id (membership id)
      const res = await fetch(`/api/projects/${id}/members/${selectedAdminForRemove.user_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.deleteFailed'));

      let successMessage = isFa
        ? `مدیر پروژه ${data.data?.username || selectedAdminForRemove.username} حذف شد`
        : `Project admin ${data.data?.username || selectedAdminForRemove.username} removed`;
      if (data.warning) {
        successMessage += ` (${data.warning})`;
      }
      
      setFormSuccess(successMessage);
      setRemoveAdminDialogOpen(false);
      setSelectedAdminForRemove(null);
      fetchProjectAdmins();
      fetchAvailableUsers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setRemoveAdminLoading(false);
    }
  };

  const canManageMembers = isSuperAdmin() || isProjectAdmin(id);

  // ── Project-level member access handlers ─────────────────────────────────
  const fetchMemberAccess = async () => {
    setMemberAccessLoading(true);
    setMemberAccessError('');
    try {
      const res = await fetch(`/api/projects/${id}/member-access`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.fetchFailed'));
      setMemberAccess(data.data || []);
    } catch (err) {
      setMemberAccessError(err.message);
    } finally {
      setMemberAccessLoading(false);
    }
  };

  const fetchEligibleMembers = async () => {
    try {
      const res = await fetch(`/api/projects/${id}/eligible-members`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (res.ok) setEligibleMembers(data.data || []);
    } catch (err) {
      console.error('Error fetching eligible members:', err);
    }
  };

  const handleAddMemberAccess = async () => {
    if (!selectedMemberForAdd) return;
    setMemberActionLoading(true);
    setFormError('');
    try {
      const res = await fetch(`/api/projects/${id}/member-access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ userId: selectedMemberForAdd, accessLevel: selectedMemberLevel })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.createFailed'));
      setFormSuccess(isFa
        ? `دسترسی سطح پروژه داده شد (${data.data?.backfilledSections ?? 0} بخش موجود اعمال شد)`
        : `Project-wide access granted (applied to ${data.data?.backfilledSections ?? 0} existing sections)`);
      setAddMemberDialogOpen(false);
      setSelectedMemberForAdd('');
      fetchMemberAccess();
      fetchEligibleMembers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setMemberActionLoading(false);
    }
  };

  const handleChangeMemberLevel = async (userId, accessLevel) => {
    setMemberActionLoading(true);
    try {
      const res = await fetch(`/api/projects/${id}/member-access/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ accessLevel })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.updateFailed'));
      setFormSuccess(isFa
        ? `دسترسی تغییر کرد (${data.data?.updatedSections ?? 0} بخش به‌روزرسانی شد)`
        : `Access level changed (${data.data?.updatedSections ?? 0} sections updated)`);
      fetchMemberAccess();
    } catch (err) {
      setFormSuccess('');
      setMemberAccessError(err.message);
    } finally {
      setMemberActionLoading(false);
    }
  };

  const handleRemoveMemberAccess = async (member) => {
    if (!window.confirm(isFa
      ? `دسترسی «${member.username}» از تمام بخش‌های این پروژه حذف شود؟`
      : `Remove "${member.username}"'s access to ALL sections of this project?`)) return;
    setMemberActionLoading(true);
    try {
      const res = await fetch(`/api/projects/${id}/member-access/${member.user_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.deleteFailed'));
      let msg = isFa ? `دسترسی ${member.username} حذف شد` : `${member.username}'s access removed`;
      if (data.warning) msg += ` (${data.warning})`;
      setFormSuccess(msg);
      fetchMemberAccess();
      fetchEligibleMembers();
    } catch (err) {
      setMemberAccessError(err.message);
    } finally {
      setMemberActionLoading(false);
    }
  };

  // Access control effect
  useEffect(() => {
    if (user?.role === 'super_admin' || user?.username === 'su-admin') {
      setHasAccess(true);
      setAccessChecked(true);
      return;
    }
    if (isProjectAdmin(id)) {
      setHasAccess(true);
      setAccessChecked(true);
      return;
    }
    const userSections = sectionMemberships.filter(s => s.project_id === id);
    setMySections(userSections);
    setHasAccess(userSections.length > 0);
    setAccessChecked(true);
  }, [id, user?.id, user?.role, user?.username, sectionMemberships, isProjectAdmin]);

  // Fetch project admins and available users on mount (for Super Admin)
  useEffect(() => {
    if (isSuperAdmin()) {
      fetchProjectAdmins();
    }
  }, [id]);

  // Fetch available users after project admins are loaded
  useEffect(() => {
    if (isSuperAdmin() && projectAdmins.length >= 0) {
      fetchAvailableUsers();
    }
  }, [id, projectAdmins]);

  // Fetch project-level member access (Super Admin or Project Admin)
  useEffect(() => {
    if (canManageMembers) {
      fetchMemberAccess();
      fetchEligibleMembers();
    }
  }, [id, canManageMembers]);

  const membersTabIndex = isSuperAdmin() ? 2 : 1;

  const drawer = null; // layout via AppLayout

  if (!accessChecked) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
    );
  }
  if (!hasAccess) {
    return (
      <AppLayout
        title={t('projects.title')}
        user={user}
        navigate={navigate}
        mobileOpen={mobileOpen}
        onMenuClick={() => setMobileOpen(!mobileOpen)}
      >
          <Alert severity="error">{t('errors.generic')}</Alert>
      </AppLayout>
    );
  }

  if (!isProjectAdmin(id) && !(user?.role === 'super_admin' || user?.username === 'su-admin')) {
    return (
      <AppLayout
        title={project?.name || t('projects.title')}
        user={user}
        navigate={navigate}
        mobileOpen={mobileOpen}
        onMenuClick={() => setMobileOpen(!mobileOpen)}
      >
          <Paper elevation={0} sx={{ width: '100%', maxWidth: 600, p: { xs: 2, sm: 4 }, borderRadius: 3, border: '1px solid', borderColor: 'divider', mx: 'auto' }}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>{t('projects.mySections')}</Typography>
            {mySections.length === 0 ? (
              <Alert severity="info">{isFa ? 'شما به هیچ بخشی از این پروژه دسترسی ندارید.' : 'You do not have access to any section of this project.'}</Alert>
            ) : (
              mySections.map(section => (
                <Box key={section.id} sx={{ mb: 2, p: 2, border: '1px solid #eee', borderRadius: 2 }}>
                  <Typography variant="subtitle1" fontWeight={600}>{section.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{section.description}</Typography>
                  <Button variant="outlined" sx={{ mt: 1 }} onClick={() => navigate(`/sections/${section.id}/tasks`)}>
                    {isFa ? 'مدیریت تسک‌ها' : 'Manage tasks'}
                  </Button>
                </Box>
              ))
            )}
          </Paper>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={project?.name || t('projects.details')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={() => setMobileOpen(!mobileOpen)}
    >
        <BreadcrumbNav projectName={project?.name} />
        
        <Paper elevation={4} sx={{ width: '100%', maxWidth: 900, p: { xs: 2, sm: 5 }, borderRadius: 4, mt: 4, mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
            <Button onClick={() => navigate(-1)} sx={{ mr: 2 }}>{t('common.back')}</Button>
            <Typography variant="h4" fontWeight={700} sx={{ flexGrow: 1, textAlign: 'center' }}>{t('projects.details')}</Typography>
            {canManageMembers && (
              <Button
                variant="outlined"
                startIcon={<AssessmentRoundedIcon />}
                onClick={() => navigate(`/projects/${id}/report`)}
              >
                {isFa ? 'گزارش پروژه' : 'Project report'}
              </Button>
            )}
          </Box>
          <Divider sx={{ mb: 3 }} />
          {projectLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
          ) : projectError ? (
            <Alert severity="error">{projectError}</Alert>
          ) : project ? (
            <>
              <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)} sx={{ mb: 3 }} variant="scrollable" allowScrollButtonsMobile>
                <Tab label={t('projects.details')} />
                {isSuperAdmin() && <Tab label={isFa ? 'مدیران پروژه' : 'Project admins'} icon={<PeopleIcon />} iconPosition="start" />}
                {canManageMembers && <Tab label={isFa ? 'اعضا و دسترسی پروژه' : 'Members & access'} icon={<VpnKeyRoundedIcon />} iconPosition="start" />}
              </Tabs>
              
              {activeTab === 0 && (
                <>
                  <Grid container spacing={4} columns={12}>
                    <Grid gridColumn="span 4">
                      <Typography color="text.secondary" fontWeight={500}>{isFa ? 'نام پروژه' : 'Project name'}</Typography>
                      <Typography variant="h6" fontWeight={700} sx={{ mt: 1 }}>{project.name}</Typography>
                    </Grid>
                    <Grid gridColumn="span 4">
                      <Typography color="text.secondary" fontWeight={500}>{t('common.status')}</Typography>
                      <Chip label={project.status} color={project.status === 'active' ? 'success' : 'default'} size="medium" sx={{ mt: 1, fontWeight: 600 }} />
                    </Grid>
                    <Grid gridColumn="span 4">
                      <Typography color="text.secondary" fontWeight={500}>{t('projects.archived')}</Typography>
                      {project.archived ? (
                        <Chip icon={<CheckCircleIcon color="success" />} label={t('dialog.yes')} color="default" size="medium" sx={{ mt: 1 }} />
                      ) : (
                        <Chip icon={<CancelIcon color="error" />} label={t('dialog.no')} color="default" size="medium" sx={{ mt: 1 }} />
                      )}
                    </Grid>
                    <Grid gridColumn="span 4">
                      <Typography color="text.secondary" fontWeight={500}>{t('common.createdAt')}</Typography>
                      <Typography sx={{ mt: 1 }}>{new Date(project.created_at).toLocaleString()}</Typography>
                    </Grid>
                    <Grid gridColumn="span 4">
                      <Typography color="text.secondary" fontWeight={500}>{t('common.updatedAt')}</Typography>
                      <Typography sx={{ mt: 1 }}>{new Date(project.updated_at).toLocaleString()}</Typography>
                    </Grid>
                    <Grid gridColumn="span 8">
                      <Typography color="text.secondary" fontWeight={500}>{t('sectionManagement.description')}</Typography>
                      <Typography sx={{ mt: 1 }}>{project.description || '-'}</Typography>
                    </Grid>
                  </Grid>
                </>
              )}
              
              {activeTab === 1 && isSuperAdmin() && (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Typography variant="h6" fontWeight={600}>{isFa ? 'مدیران پروژه' : 'Project admins'}</Typography>
                    <Button
                      variant="contained"
                      startIcon={<PersonAddIcon />}
                      onClick={() => setAddAdminDialogOpen(true)}
                      disabled={availableUsersLoading}
                    >
                      {isFa ? 'اضافه کردن مدیر' : 'Add admin'}
                    </Button>
                  </Box>
                  
                  {projectAdminsLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                      <CircularProgress />
                    </Box>
                  ) : projectAdminsError ? (
                    <Alert severity="error">{projectAdminsError}</Alert>
                  ) : projectAdmins.length === 0 ? (
                    <Alert severity="info">
                      <Typography variant="body2">
                        {isFa ? 'هیچ مدیری برای این پروژه تعیین نشده است.' : 'No admins have been assigned to this project.'}
                        <br />
                        <strong>{isFa ? 'نکته:' : 'Note:'}</strong> {isFa ? 'کاربر Super Admin به طور خودکار دسترسی کامل به تمام پروژه‌ها دارد.' : 'The Super Admin automatically has full access to all projects.'}
                      </Typography>
                    </Alert>
                  ) : (
                    <TableContainer component={Paper}>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>{t('sectionManagement.username')}</TableCell>
                            <TableCell>{t('sectionManagement.email')}</TableCell>
                            <TableCell>{t('sectionManagement.employeeId')}</TableCell>
                            <TableCell>{t('sectionManagement.addedAt')}</TableCell>
                            <TableCell>{t('sectionManagement.actions')}</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {projectAdmins.map((admin) => (
                            <TableRow key={admin.id}>
                              <TableCell>{admin.username}</TableCell>
                              <TableCell>{admin.email}</TableCell>
                              <TableCell>{admin.employee_id}</TableCell>
                              <TableCell>{new Date(admin.created_at).toLocaleString()}</TableCell>
                              <TableCell>
                                <Tooltip title={isFa ? 'حذف مدیر پروژه' : 'Remove project admin'}>
                                  <IconButton
                                    color="error"
                                    onClick={() => {
                                      setSelectedAdminForRemove(admin);
                                      setRemoveAdminDialogOpen(true);
                                    }}
                                  >
                                    <DeleteIcon />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>
              )}

              {activeTab === membersTabIndex && canManageMembers && (
                <Box>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    <Typography variant="body2">
                      {isFa ? (
                        <>دسترسی که اینجا داده می‌شود روی <strong>تمام بخش‌های این پروژه</strong> اعمال می‌شود —
                        هم بخش‌های موجود و هم بخش‌هایی که از این به بعد (مثلاً هر روز) ساخته می‌شوند.
                        دیگر لازم نیست هر روز برای بخش جدید دسترسی تکرار کنید.</>
                      ) : (
                        <>Access granted here applies to <strong>ALL sections of this project</strong> —
                        both existing sections and ones created in the future (e.g. daily).
                        No need to re-grant access for every new section.</>
                      )}
                    </Typography>
                  </Alert>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Typography variant="h6" fontWeight={600}>{isFa ? 'اعضای پروژه (دسترسی سراسری)' : 'Project members (project-wide access)'}</Typography>
                    <Button
                      variant="contained"
                      startIcon={<GroupAddIcon />}
                      onClick={() => { fetchEligibleMembers(); setAddMemberDialogOpen(true); }}
                    >
                      {isFa ? 'افزودن عضو' : 'Add member'}
                    </Button>
                  </Box>

                  {memberAccessError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setMemberAccessError('')}>{memberAccessError}</Alert>}

                  {memberAccessLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                      <CircularProgress />
                    </Box>
                  ) : memberAccess.length === 0 ? (
                    <Alert severity="info">
                      {isFa
                        ? 'هنوز هیچ کاربری دسترسی سطح پروژه ندارد. با «افزودن عضو»، کاربر به‌صورت خودکار به همه بخش‌های فعلی و آینده این پروژه دسترسی می‌گیرد.'
                        : 'No user has project-wide access yet. Using "Add member", the user automatically gets access to all current and future sections of this project.'}
                    </Alert>
                  ) : (
                    <TableContainer component={Paper}>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>{t('sectionManagement.username')}</TableCell>
                            <TableCell>{t('sectionManagement.email')}</TableCell>
                            <TableCell>{isFa ? 'سطح دسترسی (همه بخش‌ها)' : 'Access level (all sections)'}</TableCell>
                            <TableCell>{t('sectionManagement.addedAt')}</TableCell>
                            <TableCell>{t('sectionManagement.actions')}</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {memberAccess.map((member) => (
                            <TableRow key={member.id}>
                              <TableCell>{member.username}</TableCell>
                              <TableCell>{member.email}</TableCell>
                              <TableCell>
                                <Select
                                  size="small"
                                  value={member.access_level}
                                  disabled={memberActionLoading}
                                  onChange={(e) => handleChangeMemberLevel(member.user_id, e.target.value)}
                                >
                                  <MenuItem value="read_write">{t('sectionManagement.readWrite')}</MenuItem>
                                  <MenuItem value="read_only">{t('sectionManagement.readOnly')}</MenuItem>
                                </Select>
                              </TableCell>
                              <TableCell>{new Date(member.created_at).toLocaleDateString('fa-IR')}</TableCell>
                              <TableCell>
                                <Tooltip title={isFa ? 'حذف دسترسی از تمام بخش‌های پروژه' : 'Remove access to all project sections'}>
                                  <IconButton
                                    color="error"
                                    disabled={memberActionLoading}
                                    onClick={() => handleRemoveMemberAccess(member)}
                                  >
                                    <DeleteIcon />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>
              )}
            </>
          ) : null}
        </Paper>
        
        {/* Add Project Admin Dialog */}
        <Dialog open={addAdminDialogOpen} onClose={() => setAddAdminDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{isFa ? 'اضافه کردن مدیر پروژه' : 'Add project admin'}</DialogTitle>
          <DialogContent>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>{isFa ? 'نکته:' : 'Note:'}</strong>
                <br />
                {isFa
                  ? '• کاربر Super Admin به طور خودکار دسترسی کامل به تمام پروژه‌ها دارد و در این لیست نمایش داده نمی‌شود.'
                  : '• The Super Admin automatically has full access to all projects and is not shown in this list.'}
                <br />
                {isFa
                  ? '• می‌توانید چندین کاربر را به عنوان مدیر پروژه تعیین کنید.'
                  : '• You can assign multiple users as project admins.'}
                <br />
                {isFa
                  ? '• هر مدیر پروژه می‌تواند بخش‌ها و وظایف را مدیریت کند.'
                  : '• Every project admin can manage sections and tasks.'}
              </Typography>
            </Alert>
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>{t('sectionManagement.selectUser')}</InputLabel>
              <Select
                value={selectedUserForAdd}
                onChange={(e) => setSelectedUserForAdd(e.target.value)}
                label={t('sectionManagement.selectUser')}
                disabled={availableUsersLoading}
              >
                {availableUsers.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.username} - {user.employee_id}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddAdminDialogOpen(false)} disabled={addAdminLoading}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleAddProjectAdmin}
              variant="contained"
              disabled={!selectedUserForAdd || addAdminLoading}
            >
              {addAdminLoading ? <CircularProgress size={20} /> : (isFa ? 'اضافه کردن' : 'Add')}
            </Button>
          </DialogActions>
        </Dialog>
        
        {/* Remove Project Admin Dialog */}
        <Dialog open={removeAdminDialogOpen} onClose={() => setRemoveAdminDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{isFa ? 'حذف مدیر پروژه' : 'Remove project admin'}</DialogTitle>
          <DialogContent>
            <Alert severity="warning" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>{isFa ? 'هشدار:' : 'Warning:'}</strong> {isFa
                  ? 'حذف این کاربر از مدیریت پروژه باعث از دست رفتن دسترسی‌های مدیریتی وی خواهد شد.'
                  : 'Removing this user from project administration revokes their management access.'}
              </Typography>
            </Alert>
            <Typography sx={{ mb: 2 }}>
              {isFa ? <>آیا از حذف مدیر پروژه <strong>{selectedAdminForRemove?.username}</strong> اطمینان دارید؟</>
                    : <>Are you sure you want to remove <strong>{selectedAdminForRemove?.username}</strong> as project admin?</>}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {isFa ? '• این کاربر دیگر نمی‌تواند بخش‌ها و وظایف را مدیریت کند' : '• This user will no longer be able to manage sections and tasks'}
              <br />
              {isFa ? '• وظایف محول شده به این کاربر به طور خودکار لغو می‌شود' : '• Tasks assigned to this user will be automatically unassigned'}
              <br />
              {isFa ? '• این عملیات قابل بازگشت نیست' : '• This action cannot be undone'}
            </Typography>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRemoveAdminDialogOpen(false)} disabled={removeAdminLoading}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleRemoveProjectAdmin}
              variant="contained"
              color="error"
              disabled={removeAdminLoading}
            >
              {removeAdminLoading ? <CircularProgress size={20} /> : (isFa ? 'حذف مدیر' : 'Remove admin')}
            </Button>
          </DialogActions>
        </Dialog>
        
        {/* Add Project Member (project-wide access) Dialog */}
        <Dialog open={addMemberDialogOpen} onClose={() => setAddMemberDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{isFa ? 'افزودن عضو با دسترسی سطح پروژه' : 'Add member with project-wide access'}</DialogTitle>
          <DialogContent>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                {isFa
                  ? <>این دسترسی به‌صورت خودکار روی <strong>همه بخش‌های فعلی و آینده</strong> این پروژه اعمال می‌شود.</>
                  : <>This access is automatically applied to <strong>all current and future sections</strong> of this project.</>}
              </Typography>
            </Alert>
            <FormControl fullWidth sx={{ mt: 1 }}>
              <InputLabel>{t('sectionManagement.selectUser')}</InputLabel>
              <Select
                value={selectedMemberForAdd}
                onChange={(e) => setSelectedMemberForAdd(e.target.value)}
                label={t('sectionManagement.selectUser')}
              >
                {eligibleMembers.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.username}{u.employee_id ? ` - ${u.employee_id}` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>{t('sectionManagement.accessLevel')}</InputLabel>
              <Select
                value={selectedMemberLevel}
                onChange={(e) => setSelectedMemberLevel(e.target.value)}
                label={t('sectionManagement.accessLevel')}
              >
                <MenuItem value="read_write">{isFa ? 'خواندن و نوشتن (می‌تواند تسک‌ها را انجام/ویرایش کند)' : 'Read & write (can complete/edit tasks)'}</MenuItem>
                <MenuItem value="read_only">{isFa ? 'فقط خواندن (فقط مشاهده)' : 'Read only (view only)'}</MenuItem>
              </Select>
            </FormControl>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddMemberDialogOpen(false)} disabled={memberActionLoading}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleAddMemberAccess}
              variant="contained"
              disabled={!selectedMemberForAdd || memberActionLoading}
            >
              {memberActionLoading ? <CircularProgress size={20} /> : (isFa ? 'دادن دسترسی' : 'Grant access')}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Success/Error Snackbar */}
        <Snackbar
          open={!!formSuccess}
          autoHideDuration={6000}
          onClose={() => setFormSuccess('')}
        >
          <Alert onClose={() => setFormSuccess('')} severity="success">
            {formSuccess}
          </Alert>
        </Snackbar>
    </AppLayout>
  );
};

export default ProjectDetailsPage; 