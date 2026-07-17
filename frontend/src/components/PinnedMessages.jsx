import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Typography, Box, CircularProgress, Alert, Avatar,
} from '@mui/material';
import PushPinIcon from '@mui/icons-material/PushPin';
import { useTranslation } from 'react-i18next';

export default function PinnedMessages({ open, onClose, projectId: propProjectId }) {
  const { t } = useTranslation();
  const { id: projectIdParam } = useParams();
  const projectId = propProjectId || projectIdParam;
  const { socket } = useSocket();
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!projectId || !open) return;
    setLoading(true);
    setError('');
    fetch(`/api/projects/${projectId}/chat/pins`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setPins(Array.isArray(data.pins) ? data.pins : []);
        setLoading(false);
      })
      .catch(() => {
        setError(t('errors.fetchFailed'));
        setLoading(false);
      });
  }, [projectId, open]);

  useEffect(() => {
    if (!socket || !projectId) return;
    const handlePin = (msg) => setPins(p => p.some(m => m.id === msg.id) ? p : [...p, msg]);
    const handleUnpin = (id) => setPins(p => p.filter(m => m.id !== id));
    socket.on('message:pin', handlePin);
    socket.on('message:unpin', handleUnpin);
    return () => { socket.off('message:pin', handlePin); socket.off('message:unpin', handleUnpin); };
  }, [socket, projectId]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PushPinIcon fontSize="small" color="primary" />
        {t('chat.pinned')}
      </DialogTitle>
      <DialogContent dividers sx={{ bgcolor: 'background.paper', minHeight: 120 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={32} />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : pins.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" py={3}>
            {t('common.noData')}
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {pins.map(msg => (
              <Box key={msg.id}
                sx={{
                  p: 1.5, borderRadius: 2,
                  bgcolor: 'background.default',
                  border: '1px solid', borderColor: 'divider',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem', bgcolor: 'primary.main' }}>
                    {(msg.user?.username || 'U').charAt(0).toUpperCase()}
                  </Avatar>
                  <Typography variant="caption" fontWeight={700}>
                    {msg.user?.username || t('taskDetails.anonymous')}
                  </Typography>
                  <Typography variant="caption" color="text.disabled" sx={{ ml: 'auto' }}>
                    {msg.created_at ? new Date(msg.created_at).toLocaleString() : ''}
                  </Typography>
                </Box>
                <Typography variant="body2">{msg.content}</Typography>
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
