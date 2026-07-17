import React, { useState } from 'react';
import i18n from '../i18n';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Alert, Box, Typography } from '@mui/material';
import LinearProgress from '@mui/material/LinearProgress';

const getPasswordStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) score++;
  return score;
};
const getStrengthLabel = (score) => {
  switch (score) {
    case 5: return i18n.language.startsWith('fa') ? 'خیلی قوی' : 'Very strong';
    case 4: return i18n.language.startsWith('fa') ? 'قوی' : 'Strong';
    case 3: return i18n.language.startsWith('fa') ? 'متوسط' : 'Medium';
    case 2: return i18n.language.startsWith('fa') ? 'ضعیف' : 'Weak';
    default: return i18n.language.startsWith('fa') ? 'خیلی ضعیف' : 'Very weak';
  }
};

const UserForm = ({ open, onClose, onCreate, loading, error }) => {
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const [form, setForm] = useState({
    username: '',
    password: '',
    email: '',
    employee_id: '',
    job_description: '',
  });
  const [touched, setTouched] = useState(false);
  const [validation, setValidation] = useState({ username: '', email: '', employee_id: '' });
  const [checking, setChecking] = useState({ username: false, email: false, employee_id: false });

  const employeeIdPattern = /^[A-Z]{2,3}-\d{3,6}$/;
  const usernamePattern = /^[a-zA-Z0-9_.-]{3,}$/;
  const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    // Format validation
    let error = '';
    if (name === 'employee_id' && value && !employeeIdPattern.test(value)) {
      error = isFa ? 'فرمت شناسه کارمندی صحیح نیست (مثال: HR-123456)' : 'Invalid employee ID format (e.g. HR-123456)';
    }
    if (name === 'username' && value && !usernamePattern.test(value)) {
      error = isFa ? 'نام کاربری باید حداقل ۳ کاراکتر و فقط شامل حروف، اعداد و _ . - باشد' : 'Username must be at least 3 characters (letters, digits, _ . - only)';
    }
    if (name === 'email' && value && !emailPattern.test(value)) {
      error = isFa ? 'فرمت ایمیل صحیح نیست' : 'Invalid email format';
    }
    setValidation((prev) => ({ ...prev, [name]: error }));
    // Uniqueness check
    if (['username', 'email', 'employee_id'].includes(name) && value && !error) {
      setChecking((prev) => ({ ...prev, [name]: true }));
      fetch(`/api/users/check-unique?${name}=${encodeURIComponent(value)}`)
        .then(res => res.json())
        .then(data => {
          let exists = false;
          if (name === 'username') exists = data.usernameExists;
          if (name === 'email') exists = data.emailExists;
          if (name === 'employee_id') exists = data.employeeIdExists;
          setValidation((prev) => ({ ...prev, [name]: exists ? (isFa ? `${name === 'username' ? 'نام کاربری' : name === 'email' ? 'ایمیل' : 'شناسه کارمندی'} تکراری است` : `${name === 'username' ? 'Username' : name === 'email' ? 'Email' : 'Employee ID'} already exists`) : '' }));
        })
        .catch(() => setValidation((prev) => ({ ...prev, [name]: isFa ? 'خطا در بررسی یکتایی' : 'Uniqueness check failed' })))
        .finally(() => setChecking((prev) => ({ ...prev, [name]: false })));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!form.username || !form.password || !form.employee_id) {
      return;
    }
    onCreate(form);
  };

  const handleClose = () => {
    setForm({ username: '', password: '', email: '', employee_id: '', job_description: '' });
    setTouched(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isFa ? 'ایجاد کاربر جدید' : 'Create new user'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <TextField
            label={isFa ? "شناسه کارمندی" : "Employee ID"}
            name="employee_id"
            value={form.employee_id}
            onChange={handleFieldChange}
            fullWidth
            required
            margin="normal"
            placeholder={isFa ? "مثال: EMP-001 یا HR-123456" : "e.g. EMP-001 or HR-123456"}
            error={!!validation.employee_id || (touched && !form.employee_id)}
            helperText={validation.employee_id || (touched && !form.employee_id ? (isFa ? 'شناسه کارمندی الزامی است' : 'Employee ID is required') : (isFa ? 'فرمت: XX-XXX یا XXX-XXXXXX' : 'Format: XX-XXX or XXX-XXXXXX'))}
          />
          <TextField
            label={isFa ? "نام کاربری" : "Username"}
            name="username"
            value={form.username}
            onChange={handleFieldChange}
            fullWidth
            required
            margin="normal"
            error={!!validation.username || (touched && !form.username)}
            helperText={validation.username || (touched && !form.username ? (isFa ? 'نام کاربری الزامی است' : 'Username is required') : '')}
          />
          <TextField
            label={isFa ? "رمز عبور" : "Password"}
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            fullWidth
            required
            margin="normal"
            error={touched && !form.password}
            helperText={touched && !form.password ? (isFa ? 'رمز عبور الزامی است' : 'Password is required') : ''}
          />
          {form.password && (
            <Box sx={{ mt: 1, mb: 1 }}>
              <LinearProgress
                variant="determinate"
                value={getPasswordStrength(form.password) * 20}
                sx={{ height: 8, borderRadius: 2, background: '#eee', '& .MuiLinearProgress-bar': { backgroundColor: getPasswordStrength(form.password) >= 4 ? '#2e7d32' : getPasswordStrength(form.password) === 3 ? '#fbc02d' : '#d32f2f' } }}
              />
              <Typography variant="caption" color={getPasswordStrength(form.password) >= 4 ? 'success.main' : getPasswordStrength(form.password) === 3 ? 'warning.main' : 'error.main'}>
                {isFa ? 'قدرت رمز عبور' : 'Password strength'}: {getStrengthLabel(getPasswordStrength(form.password))}
              </Typography>
            </Box>
          )}
          <TextField
            label={isFa ? "ایمیل" : "Email"}
            name="email"
            type="email"
            value={form.email}
            onChange={handleFieldChange}
            fullWidth
            margin="normal"
            error={!!validation.email}
            helperText={validation.email}
          />
          <TextField
            label={isFa ? "توضیح شغلی" : "Job description"}
            name="job_description"
            value={form.job_description}
            onChange={handleChange}
            fullWidth
            margin="normal"
            multiline
            minRows={2}
          />
          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Button onClick={handleClose} color="secondary">
              {isFa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button type="submit" variant="contained" disabled={loading || !form.username || !form.password || !form.employee_id || Object.values(validation).some(Boolean)}>
              {loading ? (isFa ? 'در حال ثبت...' : 'Creating…') : (isFa ? 'ایجاد کاربر' : 'Create user')}
            </Button>
          </Box>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UserForm; 