import React, { useState, useEffect } from 'react';
import { Box, TextField, Button, Typography, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const LoginForm = () => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetch('/api/health', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => {
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem('token');
            setError(t('auth.sessionExpired'));
          }
        })
        .catch(() => {});
    }
  }, [t]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || t('auth.loginError'));
        return;
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('userLogin'));
      navigate('/dashboard');
    } catch {
      setError(t('auth.serverError'));
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setResetMsg('');
    setError('');
    try {
      const res = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || t('auth.resetError'));
        return;
      }
      setResetMsg(t('auth.resetSent'));
    } catch {
      setError(t('auth.serverError'));
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Typography variant="h5" fontWeight={700} mb={0.5}>
        {t('auth.loginTitle')}
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {t('login.tagline')}
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {resetMsg && <Alert severity="success" sx={{ mb: 2 }}>{resetMsg}</Alert>}

      {!showReset ? (
        <>
          <TextField
            label={t('auth.username')}
            name="username"
            value={form.username}
            onChange={handleChange}
            fullWidth
            margin="normal"
            required
            autoComplete="username"
          />
          <TextField
            label={t('auth.password')}
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            fullWidth
            margin="normal"
            required
            autoComplete="current-password"
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            sx={{ mt: 2, py: 1.25 }}
          >
            {t('auth.login')}
          </Button>
          <Button
            color="secondary"
            sx={{ mt: 1 }}
            fullWidth
            onClick={() => setShowReset(true)}
          >
            {t('auth.forgotPassword')}
          </Button>
        </>
      ) : (
        <>
          <TextField
            label={t('auth.resetEmail')}
            name="resetEmail"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            fullWidth
            margin="normal"
            required
            type="email"
          />
          <Button
            variant="contained"
            fullWidth
            size="large"
            sx={{ mt: 2, py: 1.25 }}
            onClick={handleResetRequest}
          >
            {t('auth.sendResetLink')}
          </Button>
          <Button color="secondary" sx={{ mt: 1 }} fullWidth onClick={() => setShowReset(false)}>
            {t('auth.backToLogin')}
          </Button>
        </>
      )}
    </Box>
  );
};

export default LoginForm;
