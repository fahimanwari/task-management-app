import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Avatar,
  IconButton,
  Alert,
  Snackbar,
  CircularProgress,
  Chip,
  Grid,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
} from '@mui/material';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useTranslation } from 'react-i18next';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  PhotoCamera as PhotoCameraIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
  Work as WorkIcon,
  Business as BusinessIcon
} from '@mui/icons-material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import LockResetIcon from '@mui/icons-material/LockReset';

const UserProfilePage = () => {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  const hasFetchedRef = useRef(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // State management
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  // Form state - Only essential fields
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    bio: '',
    phone: '',
    department: '',
    position: '',
    location: ''
  });

  // Fetch user profile
  const fetchProfile = async () => {
    if (!user || !token) {
      console.error('[UserProfilePage] No user or token found. Redirecting to login.');
      navigate('/');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('/api/profile/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        console.error('[UserProfilePage] Error response:', errData);
        throw new Error(errData.message || t('errors.fetchFailed'));
      }
      const data = await response.json();
      setProfile(data.user);
      setFormData({
        first_name: data.user.first_name || '',
        last_name: data.user.last_name || '',
        bio: data.user.bio || '',
        phone: data.user.phone || '',
        department: data.user.department || '',
        position: data.user.position || '',
        location: data.user.location || ''
      });
    } catch (err) {
      setError(err.message);
      console.error('[UserProfilePage] Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user profile on mount only
  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchProfile();
    }
  }, []);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      setError('');

      const response = await fetch('/api/profile/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || t('errors.updateFailed'));
      }

      const data = await response.json();
      setProfile(data.user);
      setEditMode(false);
      setSuccess(t('profile.updateSuccess'));
      
      // Update local storage user data
      const updatedUser = { ...user, ...data.user };
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleAvatarUpload = async () => {
    if (!selectedFile) return;

    try {
      setUploading(true);
      setError('');

      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const response = await fetch('/api/profile/me/avatar', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || (isFa ? 'خطا در آپلود آواتار' : 'Avatar upload failed'));
      }

      const data = await response.json();
      setProfile(prev => ({ ...prev, avatar: data.avatar }));
      setAvatarDialogOpen(false);
      setSelectedFile(null);
      setPreviewUrl('');
      setSuccess(isFa ? 'آواتار با موفقیت آپلود شد' : 'Avatar uploaded successfully');
      
      // Update local storage + tell live components (Header) to refresh
      const updatedUser = { ...user, avatar: data.avatar };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      window.dispatchEvent(new Event('user:updated'));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      setUploading(true);
      setError('');

      const response = await fetch('/api/profile/me/avatar', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || t('errors.deleteFailed'));
      }

      setProfile(prev => ({ ...prev, avatar: null }));
      setSuccess(isFa ? 'آواتار با موفقیت حذف شد' : 'Avatar deleted');
      
      // Update local storage + tell live components (Header) to refresh
      const updatedUser = { ...user, avatar: null };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      window.dispatchEvent(new Event('user:updated'));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const getDisplayName = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name} ${profile.last_name}`;
    }
    return profile?.username || (isFa ? 'کاربر' : 'User');
  };

  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase();
    }
    return profile?.username?.charAt(0)?.toUpperCase() || 'U';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'warning';
      case 'suspended': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'active': return t('profile.active') || 'Active';
      case 'inactive': return t('profile.inactive') || 'Inactive';
      case 'suspended': return t('profile.suspended') || 'Suspended';
      default: return t('common.noData');
    }
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess('');
    setChangingPassword(true);
    try {
      const res = await fetch('/api/users/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.message || t('profile.passwordError'));
        return;
      }
      setPasswordSuccess(t('profile.passwordChanged'));
      setOldPassword('');
      setNewPassword('');
    } catch {
      setPasswordError(t('auth.serverError'));
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!profile) {
    console.error('[UserProfilePage] Profile is null or undefined after loading!');
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Typography color="error">{t('profile.notFound')}</Typography>
      </Box>
    );
  }

  return (
    <AppLayout
      title={t('profile.title')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={handleDrawerToggle}
    >
        <BreadcrumbNav />
        
        {/* Success/Error Messages */}
        <Snackbar open={!!success} autoHideDuration={6000} onClose={() => setSuccess('')}>
          <Alert onClose={() => setSuccess('')} severity="success" sx={{ width: '100%' }}>
            {success}
          </Alert>
        </Snackbar>

        <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError('')}>
          <Alert onClose={() => setError('')} severity="error" sx={{ width: '100%' }}>
            {error}
          </Alert>
        </Snackbar>

        <Grid container spacing={3}>
          {/* Profile Header Card */}
          <Grid sx={{ width: '100%' }}>
            <Paper sx={{ 
              p: 3, 
              borderRadius: 3,
              background: 'linear-gradient(135deg, #1E1E2E 0%, #5E6AD2 100%)',
              color: 'white',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                {/* Avatar Section */}
                <Box sx={{ position: 'relative' }}>
                  <Avatar
                    src={profile?.avatar}
                    sx={{
                      width: 120,
                      height: 120,
                      fontSize: '3rem',
                      fontWeight: 600,
                      border: '4px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                    }}
                  >
                    {getInitials()}
                  </Avatar>
                  
                  <Tooltip title={t('profile.changeAvatar')} arrow>
                    <IconButton
                      onClick={() => setAvatarDialogOpen(true)}
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        bgcolor: 'primary.main',
                        color: 'white',
                        '&:hover': {
                          bgcolor: 'primary.dark',
                        },
                      }}
                    >
                      <PhotoCameraIcon />
                    </IconButton>
                  </Tooltip>
                </Box>

                {/* Profile Info */}
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                    {getDisplayName()}
                  </Typography>
                  <Typography variant="h6" sx={{ opacity: 0.9, mb: 1 }}>
                    @{profile?.username}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                    {profile?.position && (
                      <Chip 
                        label={profile.position}
                        sx={{ 
                          bgcolor: 'rgba(255, 255, 255, 0.2)',
                          color: 'white',
                          fontWeight: 600
                        }}
                      />
                    )}
                    {profile?.department && (
                      <Chip 
                        label={profile.department}
                        sx={{ 
                          bgcolor: 'rgba(255, 255, 255, 0.2)',
                          color: 'white',
                          fontWeight: 600
                        }}
                      />
                    )}
                    <Chip 
                      label={getStatusText(profile?.status)}
                      color={getStatusColor(profile?.status)}
                      sx={{ 
                        color: 'white',
                        fontWeight: 600
                      }}
                    />
                  </Box>
                  {profile?.bio && (
                    <Typography variant="body1" sx={{ mt: 2, opacity: 0.9 }}>
                      {profile.bio}
                    </Typography>
                  )}
                </Box>

                {/* Action Buttons */}
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {editMode ? (
                    <>
                      <Button
                        variant="contained"
                        onClick={handleSaveProfile}
                        disabled={loading}
                        startIcon={<SaveIcon />}
                        sx={{
                          bgcolor: 'rgba(255, 255, 255, 0.2)',
                          color: 'white',
                          '&:hover': {
                            bgcolor: 'rgba(255, 255, 255, 0.3)',
                          },
                        }}
                      >
                        {t('common.save')}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={() => setEditMode(false)}
                        disabled={loading}
                        startIcon={<CloseIcon />}
                        sx={{
                          borderColor: 'rgba(255, 255, 255, 0.5)',
                          color: 'white',
                          '&:hover': {
                            borderColor: 'white',
                            bgcolor: 'rgba(255, 255, 255, 0.1)',
                          },
                        }}
                      >
                        {t('common.cancel')}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="contained"
                      onClick={() => setEditMode(true)}
                      startIcon={<EditIcon />}
                      sx={{
                        bgcolor: 'rgba(255, 255, 255, 0.2)',
                        color: 'white',
                        '&:hover': {
                          bgcolor: 'rgba(255, 255, 255, 0.3)',
                        },
                      }}
                    >
                      {isFa ? 'ویرایش پروفایل' : 'Edit profile'}
                    </Button>
                  )}
                </Box>
              </Box>
            </Paper>
          </Grid>

          {/* Profile Form */}
          <Grid sx={{ width: { xs: '100%', md: '66.67%' } }}>
            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" sx={{ mb: 3, fontWeight: 600, color: 'primary.main' }}>
                {t('profile.personalInfo')}
              </Typography>
              
              <Grid container spacing={3}>
                <Grid sx={{ width: '100%' }}>
                  <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, color: 'text.secondary' }}>
                    {t('profile.personalInfo')}
                  </Typography>
                </Grid>
                
                <Grid sx={{ width: { xs: '100%', sm: '50%' } }}>
                  <TextField
                    fullWidth
                    label={t("profile.firstName")}
                    value={formData.first_name}
                    onChange={(e) => handleInputChange('first_name', e.target.value)}
                    disabled={!editMode}
                    InputProps={{
                      startAdornment: <PersonIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                  />
                </Grid>
                
                <Grid sx={{ width: { xs: '100%', sm: '50%' } }}>
                  <TextField
                    fullWidth
                    label={t("profile.lastName")}
                    value={formData.last_name}
                    onChange={(e) => handleInputChange('last_name', e.target.value)}
                    disabled={!editMode}
                    InputProps={{
                      startAdornment: <PersonIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                  />
                </Grid>

                <Grid sx={{ width: '100%' }}>
                  <TextField
                    fullWidth
                    label={t("profile.bio")}
                    value={formData.bio}
                    onChange={(e) => handleInputChange('bio', e.target.value)}
                    disabled={!editMode}
                    multiline
                    rows={3}
                    placeholder={t("profile.bioPlaceholder")}
                  />
                </Grid>

                <Grid sx={{ width: '100%' }}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, color: 'text.secondary' }}>
                    {t('profile.jobInfo')}
                  </Typography>
                </Grid>

                <Grid sx={{ width: { xs: '100%', sm: '50%' } }}>
                  <TextField
                    fullWidth
                    label={t("profile.department")}
                    value={formData.department}
                    onChange={(e) => handleInputChange('department', e.target.value)}
                    disabled={!editMode}
                    InputProps={{
                      startAdornment: <BusinessIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                  />
                </Grid>

                <Grid sx={{ width: { xs: '100%', sm: '50%' } }}>
                  <TextField
                    fullWidth
                    label={t("profile.position")}
                    value={formData.position}
                    onChange={(e) => handleInputChange('position', e.target.value)}
                    disabled={!editMode}
                    InputProps={{
                      startAdornment: <WorkIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                  />
                </Grid>

                <Grid sx={{ width: '100%' }}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, color: 'text.secondary' }}>
                    {t('profile.contactInfo')}
                  </Typography>
                </Grid>

                <Grid sx={{ width: { xs: '100%', sm: '50%' } }}>
                  <TextField
                    fullWidth
                    label={t("profile.phone")}
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    disabled={!editMode}
                    placeholder="+98 912 123 4567"
                    InputProps={{
                      startAdornment: <PhoneIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                  />
                </Grid>

                <Grid sx={{ width: { xs: '100%', sm: '50%' } }}>
                  <TextField
                    fullWidth
                    label={t("profile.location")}
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    disabled={!editMode}
                    
                    InputProps={{
                      startAdornment: <LocationIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                  />
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Account Info Card */}
          <Grid sx={{ width: { xs: '100%', md: '33.33%' } }}>
            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                {t('profile.accountInfo')}
              </Typography>
              
              <Box sx={{ space: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <PersonIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">{t("profile.username")}</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {profile?.username}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <EmailIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">{t("profile.email")}</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {profile?.email}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <WorkIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">{t('profile.accountStatus')}</Typography>
                    <Chip 
                      label={getStatusText(profile?.status)}
                      color={getStatusColor(profile?.status)}
                      size="small"
                      sx={{ mt: 0.5 }}
                    />
                  </Box>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LockResetIcon fontSize="small" />
                {t('profile.changePassword')}
              </Typography>
              <TextField
                fullWidth
                type="password"
                label={t('profile.currentPassword')}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                size="small"
                sx={{ mb: 1.5 }}
              />
              <TextField
                fullWidth
                type="password"
                label={t('profile.newPassword')}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                size="small"
                sx={{ mb: 1.5 }}
              />
              {passwordError && <Alert severity="error" sx={{ mb: 1 }}>{passwordError}</Alert>}
              {passwordSuccess && <Alert severity="success" sx={{ mb: 1 }}>{passwordSuccess}</Alert>}
              <Button
                variant="contained"
                fullWidth
                onClick={handleChangePassword}
                disabled={changingPassword || !oldPassword || !newPassword}
              >
                {changingPassword ? <CircularProgress size={20} color="inherit" /> : t('profile.changePassword')}
              </Button>
            </Paper>
          </Grid>
        </Grid>
        
        {/* Avatar Upload Dialog */}
        <Dialog open={avatarDialogOpen} onClose={() => setAvatarDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{t('profile.changeAvatarTitle')}</DialogTitle>
          <DialogContent>
            <Box sx={{ textAlign: 'center', py: 2 }}>
              {previewUrl ? (
                <Avatar
                  src={previewUrl}
                  sx={{ width: 150, height: 150, mx: 'auto', mb: 2 }}
                />
              ) : (
                <Avatar
                  src={profile?.avatar}
                  sx={{ width: 150, height: 150, mx: 'auto', mb: 2 }}
                >
                  {getInitials()}
                </Avatar>
              )}
              
              <input
                accept="image/*"
                style={{ display: 'none' }}
                id="avatar-file"
                type="file"
                onChange={handleFileSelect}
              />
              <label htmlFor="avatar-file">
                <Button
                  variant="contained"
                  component="div"
                  startIcon={<PhotoCameraIcon />}
                  sx={{ mb: 2 }}
                >
                  {isFa ? 'انتخاب تصویر' : 'Choose image'}
                </Button>
              </label>
              
              {profile?.avatar && (
                <Box sx={{ mt: 2 }}>
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={handleDeleteAvatar}
                    disabled={uploading}
                  >
                    {isFa ? 'حذف آواتار فعلی' : 'Delete current avatar'}
                  </Button>
                </Box>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAvatarDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button
              onClick={handleAvatarUpload}
              variant="contained"
              disabled={!selectedFile || uploading}
            >
              {uploading ? <CircularProgress size={20} /> : t('profile.upload')}
            </Button>
          </DialogActions>
        </Dialog>
    </AppLayout>
  );
};

export default UserProfilePage; 