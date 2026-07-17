import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { isAuthenticated } from '../utils/auth';

const ProtectedRoute = ({ children, requireSuperAdmin = false }) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const validateToken = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setIsValid(false);
          setIsLoading(false);
          return;
        }

        const response = await fetch('/api/auth/validate', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.valid) {
            setIsValid(true);
          } else {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setIsValid(false);
          }
        } else {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setIsValid(false);
        }
      } catch (error) {
        console.error('Token validation error:', error);
        setIsValid(false);
      } finally {
        setIsLoading(false);
      }
    };

    validateToken();
  }, []);

  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          gap: 2,
        }}
      >
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary">
          {t('auth.validating')}
        </Typography>
      </Box>
    );
  }

  if (!isValid) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  if (requireSuperAdmin) {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isSuperAdmin = user.role === 'super_admin' || user.username === 'su-admin';

    if (!isSuperAdmin) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
