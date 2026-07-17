import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { logout } from '../utils/auth';
import {
  Box, Typography, Button, CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Tooltip, Paper, AppBar, Toolbar, Drawer, List, ListItem, ListItemIcon, ListItemText, Divider,
  Tabs, Tab, Select, MenuItem, FormControl, InputLabel, Chip, Snackbar, Grid, Card, CardContent, CardActions
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import NotificationsIcon from '@mui/icons-material/Notifications';
import MenuIcon from '@mui/icons-material/Menu';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import ListAltIcon from '@mui/icons-material/ListAlt';
import TaskList from '../components/TaskList';
import TaskDetails from '../components/TaskDetails';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useMembership } from '../context/MembershipContext';
import { useTranslation } from 'react-i18next';

const SectionManagementPage = () => {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const { id } = useParams();
  const navigate = useNavigate();
  const { isProjectAdmin, loading: membershipLoading } = useMembership();
  
  // Memoize user to prevent unnecessary re-renders
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  }, []);

  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [projectError, setProjectError] = useState('');
  const [sections, setSections] = useState([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionsError, setSectionsError] = useState('');
  // With one section created per day, the list grows into the hundreds —
  // search + newest-first + incremental rendering keep it usable.
  const [sectionSearch, setSectionSearch] = useState('');
  const [sortNewestFirst, setSortNewestFirst] = useState(true);
  const [visibleSectionCount, setVisibleSectionCount] = useState(30);
  const [openSectionForm, setOpenSectionForm] = useState(false);
  const [editSectionData, setEditSectionData] = useState(null);
  const [sectionFormLoading, setSectionFormLoading] = useState(false);
  const [sectionFormError, setSectionFormError] = useState('');
  const [deleteSectionDialogOpen, setDeleteSectionDialogOpen] = useState(false);
  const [selectedSectionForDelete, setSelectedSectionForDelete] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  
  // Tab state
  const [activeTab, setActiveTab] = useState(0);
  
  // Section Members state
  const [sectionMembers, setSectionMembers] = useState([]);
  const [sectionMembersLoading, setSectionMembersLoading] = useState(false);
  const [sectionMembersError, setSectionMembersError] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [availableUsersLoading, setAvailableUsersLoading] = useState(false);
  const [selectedSection, setSelectedSection] = useState(null);
  
  // Dialog states for section members
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [removeMemberDialogOpen, setRemoveMemberDialogOpen] = useState(false);
  const [bulkAddDialogOpen, setBulkAddDialogOpen] = useState(false);
  const [changeAccessDialogOpen, setChangeAccessDialogOpen] = useState(false);
  const [selectedUserForAdd, setSelectedUserForAdd] = useState('');
  const [selectedAccessLevel, setSelectedAccessLevel] = useState('read_only');
  const [selectedMemberForRemove, setSelectedMemberForRemove] = useState(null);
  const [selectedMemberForChange, setSelectedMemberForChange] = useState(null);
  const [newAccessLevel, setNewAccessLevel] = useState('read_only');
  const [selectedUsersForBulk, setSelectedUsersForBulk] = useState([]);
  const [bulkAccessLevel, setBulkAccessLevel] = useState('read_only');
  
  // Form states
  const [addMemberLoading, setAddMemberLoading] = useState(false);
  const [removeMemberLoading, setRemoveMemberLoading] = useState(false);
  const [bulkAddLoading, setBulkAddLoading] = useState(false);
  const [changeAccessLoading, setChangeAccessLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Fetch project name only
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

  // Check if user is Super Admin or Project Admin
  const isSuperAdmin = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.username === 'su-admin';
    } catch {
      return false;
    }
  }, []);

  // Determine if user can manage sections (Super Admin or Project Admin)
  const canManageSections = useMemo(() => {
    return isSuperAdmin() || isProjectAdmin(id);
  }, [isSuperAdmin, isProjectAdmin, id]);
  
  // Only log when values actually change to reduce console spam
  useEffect(() => {
    console.log('[SectionManagementPage] canManageSections:', canManageSections, 'isProjectAdmin(id):', isProjectAdmin(id), 'id:', id, 'user:', user, 'membershipLoading:', membershipLoading);
  }, [canManageSections, isProjectAdmin, id, user, membershipLoading]);

  // Fetch sections
  const fetchSections = useCallback(() => {
    setSectionsLoading(true);
    setSectionsError('');
    const token = localStorage.getItem('token');
    if (canManageSections) {
      console.log('[SectionManagementPage][fetchSections] User:', user, 'canManageSections:', canManageSections, 'Fetching from admin endpoint /api/sections/projects/' + id);
      fetch(`/api/sections/projects/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setSections(data))
        .catch(() => setSectionsError(t('errors.fetchFailed')))
        .finally(() => setSectionsLoading(false));
    } else {
      console.log('[SectionManagementPage][fetchSections] User:', user, 'canManageSections:', canManageSections, 'Fetching from user endpoint /api/sections/my and filtering by project_id');
      fetch('/api/sections/my', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          let sections = Array.isArray(data) ? data : (data.sections || []);
          console.log('[SectionManagementPage][fetchSections] sections fetched:', sections);
          setSections(sections.filter(s => s.project_id === id));
        })
        .catch(() => setSectionsError(t('errors.fetchFailed')))
        .finally(() => setSectionsLoading(false));
    }
  }, [id, canManageSections]); // Removed user dependency

  useEffect(() => {
    if (!membershipLoading) fetchSections();
  }, [membershipLoading, fetchSections]);

  // Section CRUD handlers (same as before)
  const handleCreateSection = async (sectionData) => {
    setSectionFormLoading(true);
    setSectionFormError('');
    try {
      const res = await fetch(`/api/sections/projects/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(sectionData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.createFailed'));
      setOpenSectionForm(false);
      fetchSections();
    } catch (err) {
      setSectionFormError(err.message);
    } finally {
      setSectionFormLoading(false);
    }
  };
  const handleEditSection = async (sectionId, sectionData) => {
    setSectionFormLoading(true);
    setSectionFormError('');
    try {
      const res = await fetch(`/api/sections/${sectionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(sectionData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.updateFailed'));
      setOpenSectionForm(false);
      setEditSectionData(null);
      fetchSections();
    } catch (err) {
      setSectionFormError(err.message);
    } finally {
      setSectionFormLoading(false);
    }
  };
  const handleDeleteSection = async () => {
    if (!selectedSectionForDelete) return;
    setSectionFormLoading(true);
    setSectionFormError('');
    try {
      const res = await fetch(`/api/sections/${selectedSectionForDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.deleteFailed'));
      setDeleteSectionDialogOpen(false);
      setSelectedSectionForDelete(null);
      fetchSections();
    } catch (err) {
      setSectionFormError(err.message);
    } finally {
      setSectionFormLoading(false);
    }
  };

  // Reorder handler
  const handleReorderSection = async (sectionId, direction) => {
    const idx = sections.findIndex(s => s.id === sectionId);
    if (idx === -1) return;
    let newOrder = [...sections];
    if (direction === 'up' && idx > 0) {
      [newOrder[idx - 1], newOrder[idx]] = [newOrder[idx], newOrder[idx - 1]];
    } else if (direction === 'down' && idx < sections.length - 1) {
      [newOrder[idx + 1], newOrder[idx]] = [newOrder[idx], newOrder[idx + 1]];
    } else {
      return;
    }
    // Prepare new order array for backend
    const reordered = newOrder.map((s, i) => ({ id: s.id, order: i + 1 }));
    try {
      await fetch(`/api/sections/projects/${id}/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ order: reordered })
      });
      fetchSections();
    } catch (err) {
      setSectionsError(t('errors.updateFailed'));
    }
  };

  // Fetch section members
  const fetchSectionMembers = async (sectionId) => {
    setSectionMembersLoading(true);
    setSectionMembersError('');
    try {
      const res = await fetch(`/api/sections/${sectionId}/members`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.fetchFailed'));
      setSectionMembers(data.members || []);
    } catch (err) {
      setSectionMembersError(err.message);
    } finally {
      setSectionMembersLoading(false);
    }
  };

  // Fetch available users for assignment
  const fetchAvailableUsers = async (sectionId) => {
    setAvailableUsersLoading(true);
    try {
      // Always use the eligible-users endpoint
      const res = await fetch(`/api/sections/${sectionId}/eligible-users`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.fetchFailed'));
      // Filter out users who are already section members
      const memberUserIds = sectionMembers.map(member => member.user_id);
      const availableUsers = data.filter(user => !memberUserIds.includes(user.id));
      setAvailableUsers(availableUsers);
    } catch (err) {
      console.error('Error fetching available users:', err);
      setAvailableUsers([]);
    } finally {
      setAvailableUsersLoading(false);
    }
  };

  // Load section members when section is selected
  const handleSectionSelect = async (section) => {
    setSelectedSection(section);
    if (activeTab === 1) {
      await fetchSectionMembers(section.id);
      await fetchAvailableUsers(section.id);
    }
  };

  // Load section members when tab is active
  useEffect(() => {
    if (activeTab === 1 && selectedSection) {
      fetchSectionMembers(selectedSection.id);
      fetchAvailableUsers(selectedSection.id);
    }
  }, [activeTab, selectedSection]);

  // Add section member
  const handleAddSectionMember = async () => {
    if (!selectedUserForAdd || !selectedSection) return;
    
    setAddMemberLoading(true);
    setFormError('');
    try {
      const res = await fetch(`/api/sections/${selectedSection.id}/members`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ 
          userId: selectedUserForAdd,
          accessLevel: selectedAccessLevel
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.createFailed'));
      
      setFormSuccess(t('sections.createdSuccess'));
      setAddMemberDialogOpen(false);
      setSelectedUserForAdd('');
      setSelectedAccessLevel('read_only');
      fetchSectionMembers(selectedSection.id);
      fetchAvailableUsers(selectedSection.id);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setAddMemberLoading(false);
    }
  };

  // Remove section member
  const handleRemoveSectionMember = async () => {
    if (!selectedMemberForRemove || !selectedSection) return;
    
    setRemoveMemberLoading(true);
    setFormError('');
    try {
      const res = await fetch(`/api/sections/${selectedSection.id}/members/${selectedMemberForRemove.user_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.deleteFailed'));
      
      setFormSuccess(t('sections.deletedSuccess'));
      setRemoveMemberDialogOpen(false);
      setSelectedMemberForRemove(null);
      fetchSectionMembers(selectedSection.id);
      fetchAvailableUsers(selectedSection.id);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setRemoveMemberLoading(false);
    }
  };

  // Bulk add section members
  const handleBulkAddSectionMembers = async () => {
    if (!selectedUsersForBulk.length || !selectedSection) return;
    
    setBulkAddLoading(true);
    setFormError('');
    try {
      const res = await fetch(`/api/sections/${selectedSection.id}/members/bulk`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ 
          users: selectedUsersForBulk,
          accessLevel: bulkAccessLevel
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.createFailed'));
      
      setFormSuccess(isFa
        ? `${selectedUsersForBulk.length} عضو با موفقیت اضافه شدند`
        : `${selectedUsersForBulk.length} members added successfully`);
      setBulkAddDialogOpen(false);
      setSelectedUsersForBulk([]);
      setBulkAccessLevel('read_only');
      fetchSectionMembers(selectedSection.id);
      fetchAvailableUsers(selectedSection.id);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBulkAddLoading(false);
    }
  };

  // Change section member access level
  const handleChangeAccessLevel = async () => {
    if (!selectedMemberForChange || !selectedSection) return;
    
    setChangeAccessLoading(true);
    setFormError('');
    try {
      const res = await fetch(`/api/sections/${selectedSection.id}/members/${selectedMemberForChange.user_id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ 
          accessLevel: newAccessLevel
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.updateFailed'));
      
      setFormSuccess(t('sections.editedSuccess'));
      setChangeAccessDialogOpen(false);
      setSelectedMemberForChange(null);
      setNewAccessLevel('read_only');
      fetchSectionMembers(selectedSection.id);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setChangeAccessLoading(false);
    }
  };

  // AppBar actions (logout, etc.)
  const handleLogout = () => {
    logout(navigate);
  };

  // Fetch tasks for selected section
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetailsOpen, setTaskDetailsOpen] = useState(false);

  // Fetch tasks for selected section
  useEffect(() => {
    if (activeTab === 2 && selectedSection) {
      setTasksLoading(true);
      setTasksError('');
      fetch(`/api/sections/${selectedSection.id}/tasks`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => res.json())
        .then(data => setTasks(data))
        .catch(() => setTasksError(t('errors.fetchFailed')))
        .finally(() => setTasksLoading(false));
    }
  }, [activeTab, selectedSection]);

  return (
    <AppLayout
      title={t('projects.manageSections')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={handleDrawerToggle}
    >
        <BreadcrumbNav projectName={project?.name} />
        
        {projectLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
        ) : projectError ? (
          <Alert severity="error">{projectError}</Alert>
        ) : project ? (
          <>
            {/* Header row: title, project name, button */}
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 3, gap: 2 }}>
              <div>
                <Typography variant="h4" fontWeight="bold" gutterBottom>
                  {t('projects.manageSections')}
                </Typography>
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  {t('breadcrumb.project', 'Project')}: {project.name}
                </Typography>
              </div>
              {canManageSections && (
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                  <Button variant="outlined" color="primary" size="large" onClick={() => navigate(`/projects/${id}/report`)}>
                    {isFa ? 'گزارش پروژه' : 'Project report'}
                  </Button>
                  <Button variant="contained" color="primary" size="large" onClick={() => { setEditSectionData(null); setOpenSectionForm(true); }}>
                    {t('sections.createSection')}
                  </Button>
                </Box>
              )}
            </Box>
            {/* Tabs for main sections */}
            <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)} sx={{ mb: 3 }}>
              <Tab label={t('sectionManagement.sectionList')} />
              <Tab label={t('sectionManagement.memberManagement')} icon={<PeopleIcon />} iconPosition="start" />
            </Tabs>
            {/* Tab 0: Section list */}
            {activeTab === 0 && (
              <Box>
                {/* Search / sort toolbar for large (daily-growing) section lists */}
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
                  <TextField
                    size="small"
                    placeholder={isFa ? 'جستجوی بخش (نام یا توضیح)…' : 'Search sections (name or description)…'}
                    value={sectionSearch}
                    onChange={(e) => { setSectionSearch(e.target.value); setVisibleSectionCount(30); }}
                    sx={{ minWidth: 240, flexGrow: 1, maxWidth: 380 }}
                  />
                  <Button
                    size="small"
                    variant={sortNewestFirst ? 'contained' : 'outlined'}
                    onClick={() => setSortNewestFirst(v => !v)}
                  >
                    {sortNewestFirst ? (isFa ? 'جدیدترین اول ✓' : 'Newest first ✓') : (isFa ? 'ترتیب دستی' : 'Manual order')}
                  </Button>
                  <Typography variant="caption" color="text.secondary">
                    {isFa ? `${sections.length} بخش` : `${sections.length} sections`}
                  </Typography>
                </Box>
                {sectionsLoading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress size={32} /></Box>
                ) : sectionsError ? (
                  <Alert severity="error">{sectionsError}</Alert>
                ) : (() => {
                  const q = sectionSearch.trim().toLowerCase();
                  let displayed = q
                    ? sections.filter(s =>
                        (s.name || '').toLowerCase().includes(q) ||
                        (s.description || '').toLowerCase().includes(q))
                    : [...sections];
                  if (sortNewestFirst) {
                    displayed.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                  }
                  const total = displayed.length;
                  displayed = displayed.slice(0, visibleSectionCount);
                  // Manual reorder arrows only make sense on the untouched, full list
                  const reorderEnabled = !q && !sortNewestFirst;
                  return (
                  <>
                  <Grid container spacing={3} sx={{ mt: 2 }}>
                    {total === 0 ? (
                      <Grid item xs={12}>
                        <Typography color="text.secondary" align="center" sx={{ fontSize: 16 }}>
                          {q ? (isFa ? 'بخشی با این جستجو پیدا نشد.' : 'No sections match your search.') : t('sections.noSections')}
                        </Typography>
                      </Grid>
                    ) : (
                      displayed.map((section, idx) => (
                        <Grid item xs={12} sm={6} md={4} lg={3} key={section.id}>
                          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', boxShadow: 3, borderRadius: 3, transition: 'box-shadow 0.2s', '&:hover': { boxShadow: 8 } }}>
                            <CardContent sx={{ flexGrow: 1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                <ListAltIcon color="primary" sx={{ mr: 1 }} />
                                <Typography variant="h6" fontWeight="bold" sx={{ flexGrow: 1 }} noWrap>{section.name}</Typography>
                              </Box>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 1, minHeight: 40 }}>
                                {section.description || t('projects.noDescription')}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">{t('sections.order')}: {section.order}</Typography>
                            </CardContent>
                            <CardActions sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1 }}>
                              {canManageSections && (
                                <>
                                  <Tooltip title={t('common.edit')}>
                                    <IconButton size="medium" onClick={() => { setEditSectionData(section); setOpenSectionForm(true); }}>
                                      <EditIcon fontSize="medium" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title={t('common.delete')}>
                                    <IconButton size="medium" color="error" onClick={() => { setSelectedSectionForDelete(section); setDeleteSectionDialogOpen(true); }}>
                                      <DeleteIcon fontSize="medium" />
                                    </IconButton>
                                  </Tooltip>
                                  {reorderEnabled && (
                                    <>
                                      <Tooltip title={isFa ? 'بالا' : 'Move up'}>
                                        <span>
                                          <IconButton size="medium" disabled={idx === 0} onClick={() => handleReorderSection(section.id, 'up')}>
                                            <ArrowUpwardIcon fontSize="medium" />
                                          </IconButton>
                                        </span>
                                      </Tooltip>
                                      <Tooltip title={isFa ? 'پایین' : 'Move down'}>
                                        <span>
                                          <IconButton size="medium" disabled={idx === sections.length - 1} onClick={() => handleReorderSection(section.id, 'down')}>
                                            <ArrowDownwardIcon fontSize="medium" />
                                          </IconButton>
                                        </span>
                                      </Tooltip>
                                    </>
                                  )}
                                </>
                              )}
                              <Tooltip title={t('projects.viewDetails')}>
                                <IconButton size="medium" color="primary" onClick={() => navigate(`/sections/${section.id}`)}>
                                  <VisibilityIcon fontSize="medium" />
                                </IconButton>
                              </Tooltip>
                              <Button 
                                variant="outlined" 
                                color="secondary" 
                                size="medium" 
                                sx={{ minWidth: 120 }}
                                onClick={() => navigate(`/sections/${section.id}/tasks`)}
                              >
                                {isFa ? 'مدیریت وظایف' : 'Manage tasks'}
                              </Button>
                              {canManageSections && (
                                <Button 
                                  variant="outlined" 
                                  color="secondary" 
                                  size="medium" 
                                  sx={{ minWidth: 120 }}
                                  onClick={() => {
                                    handleSectionSelect(section);
                                    setActiveTab(1);
                                  }}
                                >
                                  {t('sectionManagement.memberManagement')}
                                </Button>
                              )}
                            </CardActions>
                          </Card>
                        </Grid>
                      ))
                    )}
                  </Grid>
                  {total > visibleSectionCount && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                      <Button variant="outlined" onClick={() => setVisibleSectionCount(c => c + 30)}>
                        {isFa
                          ? `نمایش بخش‌های بیشتر (${total - visibleSectionCount} باقی‌مانده)`
                          : `Show more sections (${total - visibleSectionCount} remaining)`}
                      </Button>
                    </Box>
                  )}
                  </>
                  );
                })()}
              </Box>
            )}
            {/* Tab 1: Member management */}
            {activeTab === 1 && (
              <Box>
                {!selectedSection ? (
                  <Alert severity="info">
                    {isFa
                      ? 'لطفاً ابتدا یک بخش را از لیست بخش‌ها انتخاب کنید تا بتوانید اعضای آن را مدیریت کنید.'
                      : 'Please select a section from the section list first to manage its members.'}
                  </Alert>
                ) : (
                  <>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                      <Typography variant="h6" fontWeight={600}>
                        {isFa ? 'اعضای بخش' : 'Section members'}: {selectedSection.name}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 2 }}>
                          <Button
                            variant="contained"
                            startIcon={<PersonAddIcon />}
                            onClick={() => setAddMemberDialogOpen(true)}
                            disabled={availableUsersLoading}
                          >
                            {isFa ? 'اضافه کردن عضو' : 'Add member'}
                          </Button>
                          <Button
                            variant="outlined"
                            startIcon={<GroupAddIcon />}
                            onClick={() => setBulkAddDialogOpen(true)}
                            disabled={availableUsersLoading}
                          >
                            {isFa ? 'اضافه کردن گروهی' : 'Bulk add'}
                          </Button>
                      </Box>
                    </Box>
                    {sectionMembersLoading ? (
                      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                        <CircularProgress />
                      </Box>
                    ) : sectionMembersError ? (
                      <Alert severity="error">{sectionMembersError}</Alert>
                    ) : sectionMembers.length === 0 ? (
                      <Alert severity="info">{isFa ? 'هیچ عضوی برای این بخش تعیین نشده است.' : 'No members have been assigned to this section.'}</Alert>
                    ) : (
                      <TableContainer component={Paper}>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>{t('sectionManagement.username')}</TableCell>
                              <TableCell>{t('sectionManagement.email')}</TableCell>
                              <TableCell>{t('sectionManagement.employeeId')}</TableCell>
                              <TableCell>{t('sectionManagement.accessLevel')}</TableCell>
                              <TableCell>{t('sectionManagement.addedAt')}</TableCell>
                              <TableCell>{t('sectionManagement.actions')}</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {sectionMembers.map((member) => (
                              <TableRow key={member.id}>
                                <TableCell>{member.username}</TableCell>
                                <TableCell>{member.email}</TableCell>
                                <TableCell>{member.employee_id}</TableCell>
                                <TableCell>
                                  <Chip 
                                    label={member.access_level === 'read_write' ? t('sectionManagement.readWrite') : t('sectionManagement.readOnly')}
                                    color={member.access_level === 'read_write' ? 'primary' : 'default'}
                                    size="small"
                                  />
                                </TableCell>
                                <TableCell>{new Date(member.created_at).toLocaleString()}</TableCell>
                                <TableCell>
                                  <Box sx={{ display: 'flex', gap: 1 }}>
                                      <Tooltip title={isFa ? 'تغییر سطح دسترسی' : 'Change access level'}>
                                        <IconButton
                                          color="primary"
                                          size="small"
                                          onClick={() => {
                                            setSelectedMemberForChange(member);
                                            setChangeAccessDialogOpen(true);
                                          }}
                                        >
                                          <EditIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                      <Tooltip title={isFa ? 'حذف عضو' : 'Remove member'}>
                                        <IconButton
                                          color="error"
                                          size="small"
                                          onClick={() => {
                                            setSelectedMemberForRemove(member);
                                            setRemoveMemberDialogOpen(true);
                                          }}
                                        >
                                          <DeleteIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </>
                )}
              </Box>
            )}
          </>
        ) : null}

        {/* Section Create/Edit Modal */}
        <Dialog open={openSectionForm} onClose={() => { setOpenSectionForm(false); setEditSectionData(null); }} maxWidth="xs" fullWidth>
          <DialogTitle>{editSectionData ? t('sections.editSection') : t('sections.createSection')}</DialogTitle>
          <Box component="form" onSubmit={e => {
            e.preventDefault();
            if (editSectionData) {
              handleEditSection(editSectionData.id, { name: e.target.name.value, description: e.target.description.value });
            } else {
              handleCreateSection({ name: e.target.name.value, description: e.target.description.value });
            }
          }}>
            <DialogContent>
              <TextField
                name="name"
                label={t('sectionManagement.sectionName')}
                defaultValue={editSectionData ? editSectionData.name : ''}
                fullWidth
                required
                margin="normal"
                inputProps={{ minLength: 3, maxLength: 50 }}
              />
              <TextField
                name="description"
                label={t('sectionManagement.description')}
                defaultValue={editSectionData ? editSectionData.description : ''}
                fullWidth
                margin="normal"
                inputProps={{ maxLength: 500 }}
                multiline
                minRows={2}
              />
            </DialogContent>
            <DialogActions>
              <Button type="button" onClick={() => { setOpenSectionForm(false); setEditSectionData(null); }} color="secondary">{t('common.cancel')}</Button>
              <Button type="submit" variant="contained" color="primary" disabled={sectionFormLoading}>
                {sectionFormLoading ? t('common.loading') : (editSectionData ? t('common.edit') : t('common.save'))}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* Section Delete Confirmation Dialog */}
        <Dialog open={deleteSectionDialogOpen} onClose={() => setDeleteSectionDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>{t('dialog.confirm') + ' ' + t('common.delete')}</DialogTitle>
          <DialogContent>
            <Typography>{t('dialog.irreversible')}</Typography>
            {sectionFormError && <Alert severity="error" sx={{ mt: 2 }}>{sectionFormError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteSectionDialogOpen(false)} color="secondary">{t('common.cancel')}</Button>
            <Button onClick={handleDeleteSection} variant="contained" color="error" disabled={sectionFormLoading}>
              {sectionFormLoading ? t('common.loading') : t('common.delete')}
            </Button>
          </DialogActions>
        </Dialog>
        
        {/* Add Section Member Dialog */}
        <Dialog open={addMemberDialogOpen} onClose={() => setAddMemberDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{isFa ? 'اضافه کردن عضو بخش' : 'Add section member'}</DialogTitle>
          <DialogContent>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>{isFa ? 'نکته:' : 'Note:'}</strong> {isFa
                  ? 'کاربر Super Admin و مدیران پروژه به طور خودکار دسترسی کامل به تمام بخش‌های این پروژه دارند و در این لیست نمایش داده نمی‌شوند.'
                  : 'The Super Admin and project admins automatically have full access to all sections of this project and are not shown in this list.'}
              </Typography>
            </Alert>
            <FormControl fullWidth sx={{ mt: 2, mb: 2 }}>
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
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>{t('sectionManagement.accessLevel')}</InputLabel>
              <Select
                value={selectedAccessLevel}
                onChange={(e) => setSelectedAccessLevel(e.target.value)}
                label={t('sectionManagement.accessLevel')}
              >
                <MenuItem value="read_only">{t('sectionManagement.readOnly')}</MenuItem>
                <MenuItem value="read_write">{t('sectionManagement.readWrite')}</MenuItem>
              </Select>
            </FormControl>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddMemberDialogOpen(false)} disabled={addMemberLoading}>
              {t('common.cancel')}
            </Button>
            <Button 
              onClick={handleAddSectionMember} 
              variant="contained" 
              disabled={!selectedUserForAdd || addMemberLoading}
            >
              {addMemberLoading ? <CircularProgress size={20} /> : (isFa ? 'اضافه کردن' : 'Add')}
            </Button>
          </DialogActions>
        </Dialog>
        
        {/* Remove Section Member Dialog */}
        <Dialog open={removeMemberDialogOpen} onClose={() => setRemoveMemberDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{isFa ? 'حذف عضو بخش' : 'Remove section member'}</DialogTitle>
          <DialogContent>
            <Typography>
              {isFa ? <>آیا از حذف عضو بخش <strong>{selectedMemberForRemove?.username}</strong> اطمینان دارید؟</>
                    : <>Are you sure you want to remove <strong>{selectedMemberForRemove?.username}</strong> from this section?</>}
            </Typography>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRemoveMemberDialogOpen(false)} disabled={removeMemberLoading}>
              {t('common.cancel')}
            </Button>
            <Button 
              onClick={handleRemoveSectionMember} 
              variant="contained" 
              color="error"
              disabled={removeMemberLoading}
            >
              {removeMemberLoading ? <CircularProgress size={20} /> : t('common.delete')}
            </Button>
          </DialogActions>
        </Dialog>
        
        {/* Change Access Level Dialog */}
        <Dialog open={changeAccessDialogOpen} onClose={() => setChangeAccessDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{isFa ? 'تغییر سطح دسترسی' : 'Change access level'}</DialogTitle>
          <DialogContent>
            <Typography sx={{ mb: 2 }}>
              {isFa ? <>تغییر سطح دسترسی برای کاربر <strong>{selectedMemberForChange?.username}</strong></>
                    : <>Change access level for <strong>{selectedMemberForChange?.username}</strong></>}
            </Typography>
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>{t('sectionManagement.newAccessLevel')}</InputLabel>
              <Select
                value={newAccessLevel}
                onChange={(e) => setNewAccessLevel(e.target.value)}
                label={t('sectionManagement.newAccessLevel')}
              >
                <MenuItem value="read_only">{t('sectionManagement.readOnly')}</MenuItem>
                <MenuItem value="read_write">{t('sectionManagement.readWrite')}</MenuItem>
              </Select>
            </FormControl>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setChangeAccessDialogOpen(false)} disabled={changeAccessLoading}>
              {t('common.cancel')}
            </Button>
            <Button 
              onClick={handleChangeAccessLevel} 
              variant="contained" 
              disabled={changeAccessLoading}
            >
              {changeAccessLoading ? <CircularProgress size={20} /> : (isFa ? 'تغییر سطح دسترسی' : 'Change access level')}
            </Button>
          </DialogActions>
        </Dialog>
        
        {/* Bulk Add Section Members Dialog */}
        <Dialog open={bulkAddDialogOpen} onClose={() => setBulkAddDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>{isFa ? 'اضافه کردن گروهی اعضای بخش' : 'Bulk add section members'}</DialogTitle>
          <DialogContent>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>{isFa ? 'نکته:' : 'Note:'}</strong> {isFa
                  ? 'کاربر Super Admin و مدیران پروژه به طور خودکار دسترسی کامل به تمام بخش‌های این پروژه دارند و در این لیست نمایش داده نمی‌شوند.'
                  : 'The Super Admin and project admins automatically have full access to all sections of this project and are not shown in this list.'}
              </Typography>
            </Alert>
            <FormControl fullWidth sx={{ mt: 2, mb: 2 }}>
              <InputLabel>{t('sectionManagement.selectUsers')}</InputLabel>
              <Select
                multiple
                value={selectedUsersForBulk}
                onChange={(e) => setSelectedUsersForBulk(e.target.value)}
                label={t('sectionManagement.selectUsers')}
                disabled={availableUsersLoading}
              >
                {availableUsers.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.username} - {user.employee_id}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>{t('sectionManagement.accessLevel')}</InputLabel>
              <Select
                value={bulkAccessLevel}
                onChange={(e) => setBulkAccessLevel(e.target.value)}
                label={t('sectionManagement.accessLevel')}
              >
                <MenuItem value="read_only">{t('sectionManagement.readOnly')}</MenuItem>
                <MenuItem value="read_write">{t('sectionManagement.readWrite')}</MenuItem>
              </Select>
            </FormControl>
            {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setBulkAddDialogOpen(false)} disabled={bulkAddLoading}>
              {t('common.cancel')}
            </Button>
            <Button 
              onClick={handleBulkAddSectionMembers} 
              variant="contained" 
              disabled={!selectedUsersForBulk.length || bulkAddLoading}
            >
              {bulkAddLoading ? <CircularProgress size={20} /> : (isFa ? `اضافه کردن ${selectedUsersForBulk.length} عضو` : `Add ${selectedUsersForBulk.length} members`)}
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

export default SectionManagementPage; 