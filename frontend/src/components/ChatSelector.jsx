import React, { useState, useEffect } from 'react';
import { 
  Box, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemButton, 
  Typography, 
  Paper,
  Chip,
  Badge,
  Divider
} from '@mui/material';
import { useSocket } from '../context/SocketContext';
import { useTranslation } from 'react-i18next';

const ChatSelector = ({ onChatSelect, selectedProjectId }) => {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const [projectChats, setProjectChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { connected } = useSocket();

  useEffect(() => {
    fetchProjectChats();
  }, []);

  const fetchProjectChats = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/chat/projects', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch project chats');
      }

      const data = await response.json();
      setProjectChats(data);
    } catch (err) {
      setError(isFa ? 'خطا در دریافت چت‌های پروژه' : 'Failed to load project chats');
      console.error('Error fetching project chats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChatSelect = (projectId, projectName) => {
    onChatSelect(projectId, projectName);
  };

  if (loading) {
    return (
      <Paper sx={{ p: 2, m: 2 }}>
        <Typography>{isFa ? 'در حال بارگذاری چت‌ها...' : 'Loading chats...'}</Typography>
      </Paper>
    );
  }

  if (error) {
    return (
      <Paper sx={{ p: 2, m: 2 }}>
        <Typography color="error">{error}</Typography>
      </Paper>
    );
  }

  if (projectChats.length === 0) {
    return (
      <Paper sx={{ p: 2, m: 2 }}>
        <Typography variant="h6" gutterBottom>
          {isFa ? 'چت‌های پروژه' : 'Project chats'}
        </Typography>
        <Typography color="text.secondary">
          {isFa ? 'شما در هیچ پروژه‌ای عضو نیستید.' : 'You are not a member of any project.'}
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 2, m: 2, maxHeight: 400, overflow: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {isFa ? 'چت‌های پروژه' : 'Project chats'}
        </Typography>
        <Chip
          label={connected ? (isFa ? 'متصل' : 'Connected') : (isFa ? 'قطع' : 'Disconnected')}
          color={connected ? 'success' : 'error'} 
          size="small" 
        />
      </Box>
      
      <Divider sx={{ mb: 2 }} />
      
      <List>
        {projectChats.map((chat) => (
          <ListItem key={chat.project_id} disablePadding>
            <ListItemButton
              selected={selectedProjectId === chat.project_id}
              onClick={() => handleChatSelect(chat.project_id, chat.project_name)}
              sx={{
                borderRadius: 1,
                mb: 0.5,
                '&.Mui-selected': {
                  backgroundColor: 'primary.light',
                  '&:hover': {
                    backgroundColor: 'primary.light',
                  }
                }
              }}
            >
              <ListItemText
                primary={chat.project_name}
                secondary={`${isFa ? 'پروژه' : 'Project'}: ${chat.project_id.slice(0, 8)}...`}
              />
              <Badge 
                badgeContent={chat.unread_count || 0} 
                color="primary"
                invisible={!chat.unread_count}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Paper>
  );
};

export default ChatSelector; 