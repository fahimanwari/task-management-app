import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, CircularProgress, Alert, Paper, Snackbar,
} from '@mui/material';
import TaskList from '../components/TaskList';
import TaskForm from '../components/TaskForm';
import TaskDetails from '../components/TaskDetails';
import { useMembership } from '../context/MembershipContext';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useTranslation } from 'react-i18next';

const SectionTaskManagerPage = () => {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user'));
  const { sectionId } = useParams();
  const navigate = useNavigate();
  const { getSectionAccessLevel, isProjectAdmin, loading: membershipLoading } = useMembership();
  const [section, setSection] = useState(null);
  const [sectionLoading, setSectionLoading] = useState(true);
  const [sectionError, setSectionError] = useState('');
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState('');
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetailsOpen, setTaskDetailsOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [eligibleUsers, setEligibleUsers] = useState([]);

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  // Fetch section info
  useEffect(() => {
    setSectionLoading(true);
    setSectionError('');
    fetch(`/api/sections/${sectionId}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setSection(data))
      .catch(() => setSectionError(t('errors.fetchFailed')))
      .finally(() => setSectionLoading(false));
  }, [sectionId]);

  // Fetch tasks for section
  const fetchTasks = useCallback(() => {
    setTasksLoading(true);
    setTasksError('');
    fetch(`/api/sections/${sectionId}/tasks`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setTasks(Array.isArray(data) ? data : Array.isArray(data.data) ? data.data : []);
      })
      .catch(() => setTasksError(t('errors.fetchFailed')))
      .finally(() => setTasksLoading(false));
  }, [sectionId]);

  useEffect(() => {
    fetchTasks();
  }, [sectionId, fetchTasks]);

  // Refresh the list when the details drawer changes a task (e.g. status)
  useEffect(() => {
    const onTaskUpdated = () => fetchTasks();
    window.addEventListener('task:updated', onTaskUpdated);
    return () => window.removeEventListener('task:updated', onTaskUpdated);
  }, [fetchTasks]);

  // Fetch eligible users when task form is opened
  useEffect(() => {
    if (taskFormOpen) {
      const fetchEligibleUsers = async () => {
        try {
          const token = localStorage.getItem('token');
          const res = await fetch(`/api/sections/${sectionId}/eligible-users?for=task`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (!res.ok) {
            setEligibleUsers([]);
            return;
          }
          const data = await res.json();
          if (Array.isArray(data)) {
            setEligibleUsers(data);
          } else {
            setEligibleUsers([]);
          }
        } catch (err) {
          setEligibleUsers([]);
        }
      };
      fetchEligibleUsers();
    }
  }, [taskFormOpen, sectionId]);

  // Determine user access level for this section
  let canEdit = false;
  let accessLevel = getSectionAccessLevel(sectionId);
  if (user?.role === 'super_admin' || user?.username === 'su-admin') {
    canEdit = true;
    accessLevel = 'admin';
  } else if (accessLevel === 'admin' || accessLevel === 'read_write') {
    canEdit = true;
  } else if (section && isProjectAdmin(section.project_id)) {
    canEdit = true;
    accessLevel = 'admin'; // Ensure project admins get full access in the form
  }

  // Build a list of users who are actually assigned to at least one task
  const assignedUserIds = Array.from(new Set(tasks.map(task => task.assigned_to).filter(Boolean)));
  const assignedUsers = eligibleUsers.filter(user => assignedUserIds.includes(user.id));

  // Handlers for task actions
  const handleEditTask = (task) => {
    setEditTask(task);
    setTaskFormOpen(true);
  };
  const handleDeleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setSnackbar({ open: true, message: data.message || t('errors.deleteFailed'), severity: 'error' });
        return;
      }
      fetchTasks();
      setSnackbar({ open: true, message: t('tasks.deleted'), severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: t('errors.deleteFailed'), severity: 'error' });
    }
  };
  const handleTaskFormClose = (refresh) => {
    setTaskFormOpen(false);
    setEditTask(null);
    if (refresh) fetchTasks();
  };
  const handleTaskDetailsOpen = (task) => {
    setSelectedTask(task);
    setTaskDetailsOpen(true);
  };
  const handleTaskDetailsClose = () => {
    setTaskDetailsOpen(false);
    setSelectedTask(null);
  };
  const handleTaskFormSubmit = async (taskData) => {
    const isEdit = !!editTask?.id;
    try {
      // Editing must UPDATE the task — previously it always POSTed a new one,
      // so every edit created a duplicate task
      const url = isEdit ? `/api/tasks/${editTask.id}` : `/api/sections/${sectionId}/tasks`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(taskData)
      });
      const data = await res.json();
      if (!res.ok) {
        setSnackbar({ open: true, message: data.message || t(isEdit ? 'errors.updateFailed' : 'errors.createFailed'), severity: 'error' });
        return;
      }
      setTaskFormOpen(false);
      setEditTask(null);
      fetchTasks();

      if (isEdit) {
        setSnackbar({ open: true, message: t('tasks.updated'), severity: 'success' });
      } else if (data.emailError) {
        setSnackbar({
          open: true,
          message: `${t('tasks.createdEmailFailed')}: ${data.emailError}`,
          severity: 'warning'
        });
      } else if (data.emailSent) {
        setSnackbar({ open: true, message: t('tasks.createdWithEmail'), severity: 'success' });
      } else {
        setSnackbar({ open: true, message: t('tasks.created'), severity: 'success' });
      }
    } catch (err) {
      setSnackbar({ open: true, message: t(isEdit ? 'errors.updateFailed' : 'errors.createFailed'), severity: 'error' });
    }
  };
  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!res.ok) {
        setSnackbar({ open: true, message: data.message || t('errors.updateFailed'), severity: 'error' });
        return;
      }
        fetchTasks();
      setSnackbar({ open: true, message: t('tasks.statusChanged'), severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: t('errors.updateFailed'), severity: 'error' });
    }
  };

  // Sidebar navigation (copied from admin pages)

  return (
    <AppLayout
      title={t('tasks.sectionTasks')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={handleDrawerToggle}
    >
        {!sectionLoading && section && (
          <BreadcrumbNav 
            projectName={section?.project_name} 
            sectionName={section?.name} 
            projectId={section?.project_id}
          />
        )}
        
        <Paper elevation={0} sx={{ width: '100%', p: { xs: 2, sm: 3 }, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
            {t('tasks.sectionTasks')}
          </Typography>
          {sectionLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
          ) : sectionError ? (
            <Alert severity="error">{sectionError}</Alert>
          ) : section ? (
            <>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>{t('breadcrumb.section')}: {section.name}</Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>{section.description}</Typography>
              {canEdit && (
              <Button variant="contained" color="primary" sx={{ mb: 3 }} onClick={() => { setEditTask(null); setTaskFormOpen(true); }}>{t('tasks.newTask')}</Button>
              )}
              {tasksLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
              ) : tasksError ? (
                <Alert severity="error">{tasksError}</Alert>
              ) : (
                <TaskList
                  tasks={tasks}
                  onEdit={handleEditTask}
                  onDelete={handleDeleteTask}
                  onAssign={async (taskId, userId) => {
                  try {
                    const res = await fetch(`/api/tasks/${taskId}/assign`, {
                      method: 'PATCH',
                      headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                      },
                      body: JSON.stringify({ assigned_to: userId })
                    });
                    const data = await res.json();
                    
                    if (!res.ok) {
                      setSnackbar({ 
                        open: true, 
                        message: data.message || t('errors.updateFailed'), 
                        severity: 'error' 
                      });
                      return;
                    }
                    
                    fetchTasks();
                    
                    // Handle email error gracefully
                    if (data.emailError) {
                      setSnackbar({ 
                        open: true, 
                        message: `${t('tasks.assignedEmailFailed')}: ${data.emailError}`,
                        severity: 'warning' 
                      });
                    } else if (data.emailSent) {
                      setSnackbar({ 
                        open: true, 
                        message: t('tasks.assignedWithEmail'), 
                        severity: 'success' 
                      });
                    } else {
                      setSnackbar({ 
                        open: true, 
                        message: t('tasks.assigned'), 
                        severity: 'success' 
                      });
                    }
                  } catch (err) {
                    setSnackbar({ 
                      open: true, 
                      message: t('errors.updateFailed'), 
                      severity: 'error' 
                    });
                  }
                }}
                  onStatusChange={handleStatusChange}
                  users={assignedUsers}
                  canEdit={canEdit}
                  loading={tasksLoading}
                  onRowClick={handleTaskDetailsOpen}
                  currentUser={user}
                  isProjectAdmin={isProjectAdmin}
                  section={section}
                />
              )}
              <TaskForm
                open={taskFormOpen}
                onClose={handleTaskFormClose}
                sectionId={sectionId}
                task={editTask}
                users={eligibleUsers}
                loading={membershipLoading}
                onSubmit={handleTaskFormSubmit}
                userSectionAccessLevel={accessLevel}
              />
              <TaskDetails
                open={taskDetailsOpen}
                onClose={handleTaskDetailsClose}
                taskId={selectedTask?.id}
                canEdit={canEdit}
                canComment={canEdit}
                canAttach={canEdit}
              />
            </>
          ) : null}
        </Paper>
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
            {snackbar.message}
          </Alert>
        </Snackbar>
    </AppLayout>
  );
};

export default SectionTaskManagerPage; 