import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, Snackbar, Alert, TextField, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import ProjectForm from '../components/ProjectForm';
import ProjectList from '../components/ProjectList';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMembership } from '../context/MembershipContext';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';

export default function ProjectsPage() {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user'));
  const { projectMemberships, loading: membershipsLoading } = useMembership();
  const [openForm, setOpenForm] = useState(false);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');
  const [editProjectDialogOpen, setEditProjectDialogOpen] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [editProjectLoading, setEditProjectLoading] = useState(false);
  const [editProjectError, setEditProjectError] = useState('');
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);
  const [selectedProjectForDelete, setSelectedProjectForDelete] = useState(null);
  const [deleteProjectLoading, setDeleteProjectLoading] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState('');
  const [archiveProjectDialogOpen, setArchiveProjectDialogOpen] = useState(false);
  const [selectedProjectForArchive, setSelectedProjectForArchive] = useState(null);
  const [archiveProjectLoading, setArchiveProjectLoading] = useState(false);
  const [archiveProjectError, setArchiveProjectError] = useState('');
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [detailsProject, setDetailsProject] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [sections, setSections] = useState([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionsError, setSectionsError] = useState('');
  const [openSectionForm, setOpenSectionForm] = useState(false);
  const [editSectionData, setEditSectionData] = useState(null);
  const [sectionFormLoading, setSectionFormLoading] = useState(false);
  const [sectionFormError, setSectionFormError] = useState('');
  const [deleteSectionDialogOpen, setDeleteSectionDialogOpen] = useState(false);
  const [selectedSectionForDelete, setSelectedSectionForDelete] = useState(null);
  const [reorderMode, setReorderMode] = useState(false);
  const navigate = useNavigate();

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  // Fetch projects from backend (with search)
  const fetchProjects = async (searchTerm = '') => {
    try {
      setLoading(true);
      setError('');
      let url;
      if (user?.role === 'super_admin' || user?.username === 'su-admin') {
        url = '/api/projects';
        if (searchTerm) url += `?q=${encodeURIComponent(searchTerm)}`;
      } else {
        url = '/api/projects/my';
        if (searchTerm) url += `?q=${encodeURIComponent(searchTerm)}`;
      }
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!res.ok) {
        let errorBody = '';
        try { errorBody = await res.text(); } catch (e) {}
        throw new Error(t('errors.fetchFailed'));
      }
      const data = await res.json();
      setProjects(data.projects || data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects(projectSearch);
  }, [projectSearch]);

  // Handler for create project
  const handleCreateProject = async (projectData) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(projectData)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || t('errors.createFailed'));
      }
      setSuccess(t('projects.createdSuccess') || 'Project created!');
      setOpenForm(false);
      fetchProjects();
      window.dispatchEvent(new CustomEvent('projectMembershipChange'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handler for edit project
  const handleEditProject = (project) => {
    setEditProject(project);
    setEditProjectDialogOpen(true);
    setEditProjectError('');
  };
  const handleSubmitEditProject = async (updatedFields) => {
    if (!editProject) return;
    setEditProjectLoading(true);
    setEditProjectError('');
    try {
      const res = await fetch(`/api/projects/${editProject.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(updatedFields)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.updateFailed'));
      setEditProjectDialogOpen(false);
      setEditProject(null);
      setSuccess(t('projects.editedSuccess') || 'Project updated!');
      fetchProjects(projectSearch);
    } catch (err) {
      setEditProjectError(err.message);
    } finally {
      setEditProjectLoading(false);
    }
  };
  // Handler for delete project
  const handleDeleteProject = (project) => {
    setSelectedProjectForDelete(project);
    setDeleteProjectDialogOpen(true);
    setDeleteProjectError('');
  };
  const confirmDeleteProject = async () => {
    if (!selectedProjectForDelete) return;
    setDeleteProjectLoading(true);
    setDeleteProjectError('');
    try {
      const res = await fetch(`/api/projects/${selectedProjectForDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.deleteFailed'));
      setDeleteProjectDialogOpen(false);
      setSelectedProjectForDelete(null);
      setSuccess(t('projects.deletedSuccess') || 'Project deleted!');
      fetchProjects(projectSearch);
      window.dispatchEvent(new CustomEvent('projectMembershipChange'));
    } catch (err) {
      setDeleteProjectError(err.message);
    } finally {
      setDeleteProjectLoading(false);
    }
  };
  // Handler for archive project
  const handleArchiveProject = (project) => {
    setSelectedProjectForArchive(project);
    setArchiveProjectDialogOpen(true);
    setArchiveProjectError('');
  };
  const confirmArchiveProject = async () => {
    if (!selectedProjectForArchive) return;
    setArchiveProjectLoading(true);
    setArchiveProjectError('');
    try {
      const res = await fetch(`/api/projects/${selectedProjectForArchive.id}/archive`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.updateFailed'));
      setArchiveProjectDialogOpen(false);
      setSelectedProjectForArchive(null);
      setSuccess(t('projects.archivedSuccess') || 'Project archived!');
      fetchProjects(projectSearch);
      window.dispatchEvent(new CustomEvent('projectMembershipChange'));
    } catch (err) {
      setArchiveProjectError(err.message);
    } finally {
      setArchiveProjectLoading(false);
    }
  };
  // Handler for project details
  const handleProjectDetails = async (project) => {
    setDetailsDialogOpen(true);
    setDetailsLoading(true);
    setDetailsError('');
    setDetailsProject(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.fetchFailed'));
      setDetailsProject(data);
    } catch (err) {
      setDetailsError(err.message);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Section management for project details
  const fetchSections = async (projectId) => {
    setSectionsLoading(true);
    setSectionsError('');
    fetch(`/api/projects/${projectId}/sections`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setSections(data);
      })
      .catch(err => setSectionsError(t('errors.fetchFailed')))
      .finally(() => setSectionsLoading(false));
  };
  const handleCreateSection = async (sectionData) => {
    setSectionFormLoading(true);
    setSectionFormError('');
    try {
      const res = await fetch(`/api/projects/${detailsProject.id}/sections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(sectionData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.createFailed'));
      setOpenSectionForm(false);
      fetchSections(detailsProject.id);
      
      // Trigger Socket.IO connection refresh for section creation (might affect project access)
      window.dispatchEvent(new CustomEvent('projectMembershipChange'));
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
      fetchSections(detailsProject.id);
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
      fetchSections(detailsProject.id);
    } catch (err) {
      setSectionFormError(err.message);
    } finally {
      setSectionFormLoading(false);
    }
  };
  const handleReorderSections = async (newOrderArray) => {
    setSectionsLoading(true);
    setSectionsError('');
    try {
      const res = await fetch(`/api/projects/${detailsProject.id}/sections/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ order: newOrderArray })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || t('errors.updateFailed'));
      fetchSections(detailsProject.id);
    } catch (err) {
      setSectionsError(err.message);
    } finally {
      setSectionsLoading(false);
    }
  };
  useEffect(() => {
    if (detailsDialogOpen && detailsProject && detailsProject.id) {
      fetchSections(detailsProject.id);
    }
  }, [detailsDialogOpen, detailsProject]);

  const filteredProjects = projectSearch
    ? projects.filter(p =>
        p.name.toLowerCase().includes(projectSearch.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(projectSearch.toLowerCase()))
      )
    : projects;

  return (
    <AppLayout
      title={t('projects.title')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={handleDrawerToggle}
    >
        <BreadcrumbNav />
        
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
          <TextField
            label={t('projects.searchPlaceholder')}
            value={projectSearch}
            onChange={e => setProjectSearch(e.target.value)}
            variant="outlined"
            size="small"
            sx={{ width: { xs: '100%', sm: 300 } }}
          />
          {(user?.role === 'super_admin' || user?.username === 'su-admin') && (
          <Button variant="contained" color="primary" onClick={() => setOpenForm(true)}>
            {t('projects.createProject')}
          </Button>
          )}
        </Box>
        {(loading || membershipsLoading) ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : (
          <>
            <ProjectList
              projects={filteredProjects}
              projectMemberships={projectMemberships}
              onEdit={user?.role === 'super_admin' || user?.username === 'su-admin' ? handleEditProject : undefined}
              onDelete={user?.role === 'super_admin' || user?.username === 'su-admin' ? handleDeleteProject : undefined}
              onArchive={user?.role === 'super_admin' || user?.username === 'su-admin' ? handleArchiveProject : undefined}
              onDetails={handleProjectDetails}
              onViewDetails={project => navigate(`/projects/${project.id}/details`)}
              onManageSections={project => navigate(`/projects/${project.id}/sections`)}
              onGoToChat={project => navigate(`/projects/${project.id}/chat`)}
            />
            {!(user?.role === 'super_admin' || user?.username === 'su-admin') && (
              <Alert severity="info" sx={{ mt: 2 }}>
                t('projects.readOnlyNote') || 'You can view assigned projects only.'
              </Alert>
            )}
          </>
        )}
        {/* Edit Project Dialog */}
        <ProjectForm
          open={editProjectDialogOpen}
          onClose={() => setEditProjectDialogOpen(false)}
          onSubmit={handleSubmitEditProject}
          loading={editProjectLoading}
          error={editProjectError}
          initialValues={editProject}
          submitLabel={t('projects.editProject')}
        />
        {/* Delete Project Dialog */}
        <Dialog open={deleteProjectDialogOpen} onClose={() => setDeleteProjectDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>{t('projects.confirmDelete') || 'Confirm Delete'}</DialogTitle>
          <DialogContent>
            <Typography>{t('projects.confirmDeleteMsg') || 'Are you sure? This cannot be undone.'}</Typography>
            {deleteProjectError && <Alert severity="error" sx={{ mt: 2 }}>{deleteProjectError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteProjectDialogOpen(false)} color="secondary">{t('common.cancel')}</Button>
            <Button onClick={confirmDeleteProject} variant="contained" color="error" disabled={deleteProjectLoading}>
              {deleteProjectLoading ? t('common.loading') : t('dialog.delete')}
            </Button>
          </DialogActions>
        </Dialog>
        {/* Archive Project Dialog */}
        <Dialog open={archiveProjectDialogOpen} onClose={() => setArchiveProjectDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>{t('projects.confirmArchive') || 'Confirm Archive'}</DialogTitle>
          <DialogContent>
            <Typography>{t('projects.confirmArchiveMsg') || 'Archive this project?'}</Typography>
            {archiveProjectError && <Alert severity="error" sx={{ mt: 2 }}>{archiveProjectError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setArchiveProjectDialogOpen(false)} color="secondary">{t('common.cancel')}</Button>
            <Button onClick={confirmArchiveProject} variant="contained" color="primary" disabled={archiveProjectLoading}>
              {archiveProjectLoading ? t('common.loading') : t('projects.archive')}
            </Button>
          </DialogActions>
        </Dialog>
        {/* Project Details Dialog */}
        <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{t('projects.details')}</DialogTitle>
          <DialogContent>
            {detailsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
            ) : detailsError ? (
              <Alert severity="error">{detailsError}</Alert>
            ) : detailsProject ? (
              <Box>
                <Typography variant="h6">{detailsProject.name}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{detailsProject.description}</Typography>
                <Typography variant="body2">{t('common.status')}: {detailsProject.status}</Typography>
                <Typography variant="body2">{t('projects.archived')}: {detailsProject.archived ? t('dialog.yes') : t('dialog.no')}</Typography>
                <Typography variant="body2">{t('common.createdAt')}: {new Date(detailsProject.created_at).toLocaleString()}</Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>{t('common.updatedAt')}: {new Date(detailsProject.updated_at).toLocaleString()}</Typography>
                {/* Section Management UI */}
                <Box sx={{ mt: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>{t('nav.sections') || 'Sections'}</Typography>
                    <Button variant="contained" size="small" onClick={() => { setEditSectionData(null); setOpenSectionForm(true); }}>{t('sections.createSection')}</Button>
                  </Box>
                  {sectionsLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress size={24} /></Box>
                  ) : sectionsError ? (
                    <Alert severity="error">{sectionsError}</Alert>
                  ) : (
                    <>
                      {sections.length === 0 ? (
                        <Typography color="text.secondary">{t('sections.noSections')}</Typography>
                      ) : (
                        <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                          {sections.map((section, idx) => (
                            <Box key={section.id} component="li" sx={{ display: 'flex', alignItems: 'center', mb: 1, border: '1px solid #eee', borderRadius: 2, p: 1 }}>
                              <Box sx={{ flexGrow: 1 }}>
                                <Typography variant="subtitle2">{section.name}</Typography>
                                <Typography variant="body2" color="text.secondary">{section.description}</Typography>
                                <Typography variant="caption" color="text.secondary">{section.order}</Typography>
                              </Box>
                              <Button size="small" onClick={() => { setEditSectionData(section); setOpenSectionForm(true); }} sx={{ mx: 0.5 }}>{t('common.edit')}</Button>
                              <Button size="small" color="error" onClick={() => { setSelectedSectionForDelete(section); setDeleteSectionDialogOpen(true); }} sx={{ mx: 0.5 }}>{t('dialog.delete')}</Button>
                              <Button size="small" disabled={idx === 0} onClick={() => {
                                if (idx > 0) {
                                  const newOrder = [...sections];
                                  [newOrder[idx - 1].order, newOrder[idx].order] = [newOrder[idx].order, newOrder[idx - 1].order];
                                  handleReorderSections(newOrder.map(s => ({ id: s.id, order: s.order })));
                                }
                              }}>▲</Button>
                              <Button size="small" disabled={idx === sections.length - 1} onClick={() => {
                                if (idx < sections.length - 1) {
                                  const newOrder = [...sections];
                                  [newOrder[idx + 1].order, newOrder[idx].order] = [newOrder[idx].order, newOrder[idx + 1].order];
                                  handleReorderSections(newOrder.map(s => ({ id: s.id, order: s.order })));
                                }
                              }}>▼</Button>
                            </Box>
                          ))}
                        </Box>
                      )}
                    </>
                  )}
                  {sectionFormError && <Alert severity="error" sx={{ mt: 1 }}>{sectionFormError}</Alert>}
                </Box>
              </Box>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsDialogOpen(false)} color="primary">{t('dialog.close')}</Button>
          </DialogActions>
          {/* Section Create/Edit Modal */}
          <Dialog open={openSectionForm} onClose={() => { setOpenSectionForm(false); setEditSectionData(null); }} maxWidth="xs" fullWidth>
            <DialogTitle>{editSectionData ? t('sections.editSection') : t('sections.createSection')}</DialogTitle>
            <DialogContent>
              <Box component="form" onSubmit={e => {
                e.preventDefault();
                if (editSectionData) {
                  handleEditSection(editSectionData.id, { name: e.target.name.value, description: e.target.description.value });
                } else {
                  handleCreateSection({ name: e.target.name.value, description: e.target.description.value });
                }
              }}>
                <TextField
                  name="name"
                  label={t('sections.sectionName')}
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
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setOpenSectionForm(false); setEditSectionData(null); }} color="secondary">{t('common.cancel')}</Button>
              <Button onClick={e => {
                const form = e.target.closest('form');
                if (form) form.requestSubmit();
              }} variant="contained" color="primary" disabled={sectionFormLoading}>
                {sectionFormLoading ? t('common.loading') : (editSectionData ? t('common.edit') : t('common.save'))}
              </Button>
            </DialogActions>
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
                {sectionFormLoading ? t('common.loading') : t('dialog.delete')}
              </Button>
            </DialogActions>
          </Dialog>
        </Dialog>
        {/* Create Project Dialog */}
        <ProjectForm
          open={openForm}
          onClose={() => setOpenForm(false)}
          onSubmit={handleCreateProject}
          loading={loading}
          error={error}
          submitLabel={t('projects.createProject')}
          disabled={!(user?.role === 'super_admin' || user?.username === 'su-admin')}
        />
        <Snackbar open={!!success} autoHideDuration={4000} onClose={() => setSuccess('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
          <Alert onClose={() => setSuccess('')} severity="success" sx={{ width: '100%' }}>{success}</Alert>
        </Snackbar>
    </AppLayout>
  );
} 