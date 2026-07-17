import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Typography, Box, CircularProgress, Alert, Divider,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

export default function AuditLogModal({ open, onClose, canView, projectId: propProjectId }) {
  const { t } = useTranslation();
  const { id: projectIdParam } = useParams();
  const projectId = propProjectId || projectIdParam;
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !canView || !projectId) return;
    setLoading(true);
    setError('');
    fetch(`/api/projects/${projectId}/chat/audit`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setLogs(Array.isArray(data.audit) ? data.audit : []);
        setLoading(false);
      })
      .catch(() => {
        setError(t('errors.fetchFailed'));
        setLoading(false);
      });
  }, [open, canView, projectId]);

  if (!open || !canView) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{t('chat.audit')}</DialogTitle>
      <DialogContent dividers sx={{ bgcolor: 'background.paper', maxHeight: 480 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : logs.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" py={3}>
            {t('common.noData')}
          </Typography>
        ) : (
          <Box component="ul" sx={{ p: 0, listStyle: 'none', m: 0 }}>
            {logs.map((log, i) => (
              <Box component="li" key={log.id || i}
                sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
              >
                <Typography variant="body2" fontWeight={600}>{log.action}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {log.actor?.username || log.actor_id}
                  {log.target_user ? ` → ${log.target_user.username}` : ''}
                  {log.timestamp ? ` · ${new Date(log.timestamp).toLocaleString()}` : ''}
                </Typography>
                {log.details && (
                  <Box component="pre"
                    sx={{
                      bgcolor: 'background.default', p: 1, borderRadius: 1,
                      fontSize: 11, mt: 0.5, overflow: 'auto',
                      border: '1px solid', borderColor: 'divider',
                    }}
                  >
                    {JSON.stringify(log.details, null, 2)}
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('dialog.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
