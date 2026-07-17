import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, Snackbar, Alert, TextField, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Checkbox, Avatar, Chip, IconButton } from '@mui/material';
import UserForm from '../components/UserForm';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import LockResetIcon from '@mui/icons-material/LockReset';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';

export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const [openUserForm, setOpenUserForm] = useState(false);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);
  const [editValidation, setEditValidation] = useState({ username: '', email: '', employee_id: '' });
  const [editChecking, setEditChecking] = useState({ username: false, email: false, employee_id: false });
  const [resetPwDialogOpen, setResetPwDialogOpen] = useState(false);
  const [resetPwUser, setResetPwUser] = useState(null);
  const [resetPw, setResetPw] = useState('');
  const [resetPwTouched, setResetPwTouched] = useState(false);
  const [resetPwLoading, setResetPwLoading] = useState(false);
  const [resetPwError, setResetPwError] = useState('');
  const [resetPwSuccess, setResetPwSuccess] = useState('');
  const [success, setSuccess] = useState('');
  const [userSuccess, setUserSuccess] = useState('');
  const [userError, setUserError] = useState('');
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  
  const user = JSON.parse(localStorage.getItem('user'));
  useEffect(() => {
    if (!user || (user.role !== 'super_admin' && user.username !== 'su-admin')) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Fetch users from backend
  const fetchUsers = async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const res = await fetch('/api/users/all', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || (isFa ? 'خطا در دریافت لیست کاربران' : 'Failed to load users'));
      setUsers(data.users);
    } catch (err) {
      setUsersError(err.message);
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handler for create user
  const handleCreateUser = async (userData) => {
    setUsersLoading(true);
    setUserError('');
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(userData)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || t('errors.createFailed'));
      }
      setUserSuccess(t('users.createdSuccess'));
      setOpenUserForm(false);
      fetchUsers();
    } catch (err) {
      setUserError(err.message);
    } finally {
      setUsersLoading(false);
    }
  };

  // Handler for selecting users
  const handleUserSelect = (userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };
  const filteredUsers = users.filter(
    (u) =>
      u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.email && u.email.toLowerCase().includes(userSearch.toLowerCase()))
  );

  // Handler for opening edit dialog
  const handleEditUser = (user) => {
    setEditUser(user);
    setEditDialogOpen(true);
  };
  // Handler for opening delete dialog
  const handleDeleteUser = (user) => {
    setDeleteUser(user);
    setDeleteDialogOpen(true);
  };
  // Handler for confirming delete
  const confirmDeleteUser = async () => {
    if (!deleteUser) return;
    try {
      const res = await fetch(`/api/users/${deleteUser.id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
      if (!res.ok) {
        const errData = await res.json();
        setUserError(errData.message || t('errors.deleteFailed'));
      } else {
        setUserSuccess(t('users.deletedSuccess'));
        setDeleteDialogOpen(false);
        setDeleteUser(null);
        fetchUsers();
      }
    } catch (err) {
      setUserError(t('errors.deleteFailed'));
    }
  };
  // Handler for saving edit
  const handleSaveEditUser = async (updatedUser) => {
    try {
      const res = await fetch(`/api/users/${updatedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(updatedUser)
      });
      if (!res.ok) {
        const errData = await res.json();
        setUserError(errData.message || t('errors.updateFailed'));
      } else {
        setUserSuccess(t('users.editedSuccess'));
        setEditDialogOpen(false);
        setEditUser(null);
        fetchUsers();
      }
    } catch (err) {
      setUserError(t('errors.updateFailed'));
    }
  };

  // Handler for password reset
  const handleOpenResetPw = (user) => {
    setResetPwUser(user);
    setResetPw('');
    setResetPwTouched(false);
    setResetPwError('');
    setResetPwSuccess('');
    setResetPwDialogOpen(true);
  };
  const handleCloseResetPw = () => {
    setResetPwDialogOpen(false);
    setResetPwUser(null);
    setResetPw('');
    setResetPwTouched(false);
    setResetPwError('');
    setResetPwSuccess('');
  };
  const handleSubmitResetPw = async (e) => {
    e.preventDefault();
    setResetPwTouched(true);
    setResetPwError('');
    setResetPwSuccess('');
    if (!resetPw || !strongPassword.test(resetPw)) {
      setResetPwError(t('users.passwordStrengthError') || 'Password must be at least 8 characters with uppercase, lowercase, number and symbol.');
      return;
    }
    setResetPwLoading(true);
    try {
      const res = await fetch(`/api/users/${resetPwUser.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ newPassword: resetPw })
      });
      const data = await res.json();
      if (!res.ok) {
        setResetPwError(data.message || t('profile.passwordError'));
      } else {
        setResetPwSuccess(t('users.passwordResetSuccess'));
        setTimeout(() => handleCloseResetPw(), 1200);
      }
    } catch (err) {
      setResetPwError(t('auth.serverError'));
    } finally {
      setResetPwLoading(false);
    }
  };

  // Real-time validation handler
  const employeeIdPattern = /^[A-Z]{2,3}-\d{3,6}$/;
  const usernamePattern = /^[a-zA-Z0-9_.-]{3,}$/;
  const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const handleEditFieldChange = (field, value) => {
    if (!editUser) return;
    setEditUser({ ...editUser, [field]: value });
    // Format validation
    let error = '';
    if (field === 'employee_id' && value && !employeeIdPattern.test(value)) {
      error = isFa ? 'فرمت شناسه کارمندی صحیح نیست (مثال: HR-123456)' : 'Invalid employee ID format (example: HR-123456)';
    }
    if (field === 'username' && value && !usernamePattern.test(value)) {
      error = isFa ? 'نام کاربری باید حداقل ۳ کاراکتر و فقط شامل حروف، اعداد و _ . - باشد' : 'Username must be at least 3 characters and only letters, numbers and _ . -';
    }
    if (field === 'email' && value && !emailPattern.test(value)) {
      error = isFa ? 'فرمت ایمیل صحیح نیست' : 'Invalid email format';
    }
    setEditValidation((prev) => ({ ...prev, [field]: error }));
    // Uniqueness check (debounced)
    if (['username', 'email', 'employee_id'].includes(field) && value && !error) {
      setEditChecking((prev) => ({ ...prev, [field]: true }));
      fetch(`/api/users/check-unique?${field}=${encodeURIComponent(value)}&excludeId=${editUser.id}`)
        .then(res => res.json())
        .then(data => {
          let exists = false;
          if (field === 'username') exists = data.usernameExists;
          if (field === 'email') exists = data.emailExists;
          if (field === 'employee_id') exists = data.employeeIdExists;
          const fieldLabel = field === 'username'
            ? (isFa ? 'نام کاربری' : 'Username')
            : field === 'email'
              ? (isFa ? 'ایمیل' : 'Email')
              : (isFa ? 'شناسه کارمندی' : 'Employee ID');
          setEditValidation((prev) => ({ ...prev, [field]: exists ? (isFa ? `${fieldLabel} تکراری است` : `${fieldLabel} already exists`) : '' }));
        })
        .catch(() => setEditValidation((prev) => ({ ...prev, [field]: isFa ? 'خطا در بررسی یکتایی' : 'Uniqueness check failed' })))
        .finally(() => setEditChecking((prev) => ({ ...prev, [field]: false })));
    }
  };

  return (
    <AppLayout
      title={t('users.title')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={handleDrawerToggle}
    >
        <BreadcrumbNav />
        
        <Button variant="contained" color="primary" onClick={() => setOpenUserForm(true)} sx={{ mb: 2 }}>
          {t('users.createUser')}
        </Button>
        {user?.role === 'super_admin' || user?.username === 'su-admin' ? (
        <UserForm
          open={openUserForm}
          onClose={() => setOpenUserForm(false)}
          onCreate={handleCreateUser}
          loading={usersLoading}
          error={userError}
        />
        ) : null}
        <Box mt={3}>
          <TextField
            label={t('users.searchPlaceholder')}
            value={userSearch}
            onChange={e => setUserSearch(e.target.value)}
            fullWidth
            margin="normal"
            size="small"
            sx={{ maxWidth: 400, mb: 2 }}
          />
          {usersLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box>
          ) : usersError ? (
            <Alert severity="error">{usersError}</Alert>
          ) : (
            <TableContainer component={Paper} sx={{ mt: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox"></TableCell>
                    <TableCell>{t('profile.firstName')} / {t('profile.lastName')}</TableCell>
                    <TableCell>{t('profile.username')}</TableCell>
                    <TableCell>{t('profile.email')}</TableCell>
                    <TableCell>{t('profile.department')}</TableCell>
                    <TableCell>{t('profile.position')}</TableCell>
                    <TableCell>{t('profile.accountStatus')}</TableCell>
                    <TableCell align="center">{t('common.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id} hover selected={selectedUsers.includes(user.id)}>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onChange={() => handleUserSelect(user.id)}
                          color="primary"
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar
                            src={user.avatar}
                            sx={{ 
                              width: 32, 
                              height: 32, 
                              fontSize: '0.8rem',
                              fontWeight: 600
                            }}
                          >
                            {user.first_name && user.last_name 
                              ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase()
                              : user.username?.charAt(0)?.toUpperCase() || 'U'
                            }
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {user.first_name && user.last_name 
                                ? `${user.first_name} ${user.last_name}`
                                : user.username
                              }
                            </Typography>
                            {user.first_name && user.last_name && (
                              <Typography variant="caption" color="text.secondary">
                                @{user.username}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>{user.username}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {user.department ? (
                          <Chip label={user.department} size="small"
                            sx={{ backgroundColor: 'rgba(25,118,210,0.1)', color: 'primary.main', fontWeight: 600 }} />
                        ) : (
                          <Typography variant="body2" color="text.secondary">{t('users.notDefined')}</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.position ? (
                          <Chip label={user.position} size="small"
                            sx={{ backgroundColor: 'rgba(156,39,176,0.1)', color: 'secondary.main', fontWeight: 600 }} />
                        ) : (
                          <Typography variant="body2" color="text.secondary">{t('users.notDefined')}</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={user.username === 'su-admin' ? t('users.superAdmin') : t('users.regularUser')}
                          size="small"
                          sx={{
                            bgcolor: user.username === 'su-admin' ? 'error.main' : 'info.light',
                            color: user.username === 'su-admin' ? '#fff' : 'info.dark',
                            fontWeight: 600,
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton onClick={() => handleEditUser(user)} size="small" color="primary">
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => handleDeleteUser(user)}
                          size="small"
                          color="error"
                          disabled={user.username === 'su-admin'}
                        >
                          <DeleteIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => handleOpenResetPw(user)}
                          size="small"
                          color="secondary"
                          disabled={user.username === 'su-admin'}
                        >
                          <LockResetIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
        {/* Edit User Dialog */}
        <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{t('users.editUser')}</DialogTitle>
          <DialogContent>
            {editUser && (
              <Box component="form" onSubmit={e => { e.preventDefault(); if (!Object.values(editValidation).some(Boolean)) handleSaveEditUser(editUser); }}>
                <TextField
                  label={t('profile.username')}
                  value={editUser.username}
                  onChange={e => handleEditFieldChange('username', e.target.value)}
                  fullWidth margin="normal"
                  disabled={editUser.username === 'su-admin'}
                  error={!!editValidation.username}
                  helperText={editValidation.username}
                />
                <TextField
                  label={t('profile.email')}
                  value={editUser.email}
                  onChange={e => handleEditFieldChange('email', e.target.value)}
                  fullWidth margin="normal"
                  error={!!editValidation.email}
                  helperText={editValidation.email}
                />
                <TextField
                  label={t('sectionManagement.employeeId')}
                  value={editUser.employee_id || ''}
                  onChange={e => handleEditFieldChange('employee_id', e.target.value)}
                  fullWidth margin="normal"
                  disabled={editUser.username === 'su-admin'}
                  error={!!editValidation.employee_id}
                  helperText={editValidation.employee_id}
                />
                <TextField
                  label={t('profile.bio')}
                  value={editUser.job_description || ''}
                  onChange={e => handleEditFieldChange('job_description', e.target.value)}
                  fullWidth margin="normal"
                  disabled={editUser.username === 'su-admin'}
                />
                <DialogActions>
                  <Button onClick={() => setEditDialogOpen(false)} color="secondary">{t('dialog.cancel')}</Button>
                  <Button type="submit" variant="contained" color="primary" disabled={Object.values(editValidation).some(Boolean)}>
                    {t('users.saveChanges')}
                  </Button>
                </DialogActions>
              </Box>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>{t('users.confirmDelete')}</DialogTitle>
          <DialogContent>
            <Typography>{t('users.confirmDeleteMsg')}</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)} color="secondary">{t('dialog.cancel')}</Button>
            <Button onClick={confirmDeleteUser} variant="contained" color="error">{t('dialog.delete')}</Button>
          </DialogActions>
        </Dialog>

        {/* Reset Password Dialog */}
        <Dialog open={resetPwDialogOpen} onClose={handleCloseResetPw} maxWidth="xs" fullWidth>
          <DialogTitle>{t('users.resetPassword')}</DialogTitle>
          <DialogContent>
            <form onSubmit={handleSubmitResetPw}>
              <TextField
                label={t('users.newPassword')}
                type="password"
                value={resetPw}
                onChange={e => setResetPw(e.target.value)}
                fullWidth required margin="normal"
                error={resetPwTouched && (!resetPw || !strongPassword.test(resetPw))}
                helperText={resetPwTouched && !resetPw
                  ? t('errors.generic')
                  : resetPwTouched && !strongPassword.test(resetPw)
                  ? t('users.passwordStrengthError') || 'Min 8 chars with uppercase, lowercase, number and symbol'
                  : ''}
              />
              {resetPwError && <Alert severity="error" sx={{ mt: 1 }}>{resetPwError}</Alert>}
              {resetPwSuccess && <Alert severity="success" sx={{ mt: 1 }}>{resetPwSuccess}</Alert>}
              <DialogActions>
                <Button onClick={handleCloseResetPw} color="secondary">{t('dialog.cancel')}</Button>
                <Button type="submit" variant="contained" color="primary" disabled={resetPwLoading}>
                  {resetPwLoading ? t('common.loading') : t('users.resetPassword')}
                </Button>
              </DialogActions>
            </form>
          </DialogContent>
        </Dialog>
        <Snackbar open={!!success} autoHideDuration={4000} onClose={() => setSuccess('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
          <Alert onClose={() => setSuccess('')} severity="success" sx={{ width: '100%' }}>{success}</Alert>
        </Snackbar>
        <Snackbar open={!!userSuccess} autoHideDuration={4000} onClose={() => setUserSuccess('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
          <Alert onClose={() => setUserSuccess('')} severity="success" sx={{ width: '100%' }}>{userSuccess}</Alert>
        </Snackbar>
        <Snackbar open={!!userError && !openUserForm} autoHideDuration={4000} onClose={() => setUserError('')} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
          <Alert onClose={() => setUserError('')} severity="error" sx={{ width: '100%' }}>{userError}</Alert>
        </Snackbar>
    </AppLayout>
  );
} 