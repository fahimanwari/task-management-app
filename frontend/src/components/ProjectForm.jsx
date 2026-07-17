import React, { useState, useEffect } from 'react';
import {
  Box, Button, TextField, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, CircularProgress,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

const maxDescriptionLength = 500;

const ProjectForm = ({ open, onClose, onCreate, onSubmit, loading, error, initialValues, submitLabel, disabled }) => {
  const { t } = useTranslation();
  const [name, setName] = useState(initialValues?.name || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [touched, setTouched] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!open) {
      setName(initialValues?.name || '');
      setDescription(initialValues?.description || '');
      setTouched(false);
      setSuccess('');
    } else if (initialValues) {
      setName(initialValues.name || '');
      setDescription(initialValues.description || '');
    }
  }, [open, initialValues]);

  const nameError = touched && !name.trim() ? t('errors.generic') : '';
  const descError = description.length > maxDescriptionLength ? t('errors.generic') : '';
  const isValid = name.trim().length >= 2 && !nameError && !descError;

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return;
    if (onSubmit) {
      onSubmit({ name: name.trim(), description: description.trim() });
    } else if (onCreate) {
      onCreate({ name: name.trim(), description: description.trim() });
      setSuccess(t('projects.createdSuccess'));
      setTimeout(() => { setSuccess(''); handleClose(); }, 1200);
    }
  };

  const handleClose = () => {
    setName(''); setDescription(''); setTouched(false); setSuccess('');
    onClose();
  };

  const isEdit = !!onSubmit;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isEdit ? t('projects.editProject') : t('projects.createProject')}
      </DialogTitle>
      <DialogContent sx={{ bgcolor: 'background.paper' }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            label={t('projects.title').replace(' Management', '') + ' Name *'}
            value={name}
            onChange={e => setName(e.target.value)}
            fullWidth required margin="normal"
            error={!!nameError}
            helperText={nameError || t('sectionManagement.sectionName')}
            autoFocus
            disabled={disabled}
          />
          <TextField
            label={t('sectionManagement.description')}
            value={description}
            onChange={e => setDescription(e.target.value)}
            fullWidth margin="normal" multiline minRows={2}
            error={!!descError}
            helperText={`${description.length}/${maxDescriptionLength}`}
            disabled={disabled}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="secondary">{t('dialog.cancel')}</Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !isValid || disabled}
        >
          {loading
            ? <CircularProgress size={22} color="inherit" />
            : submitLabel || (isEdit ? t('common.edit') : t('common.save'))}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProjectForm;
