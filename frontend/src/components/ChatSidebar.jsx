import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSocket } from '../context/SocketContext';
import { useMembership } from '../context/MembershipContext';
import { 
  Box, 
  Typography, 
  List, 
  ListItem, 
  ListItemAvatar, 
  ListItemText, 
  Avatar, 
  Chip, 
  Button, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  CircularProgress, 
  Alert,
  Divider,
  IconButton,
  Tooltip,
  Paper,
  Badge,
  Fade,
  Zoom
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Person as PersonIcon,
  Group as GroupIcon,
  OnlinePrediction as OnlineIcon,
  OfflineBolt as OfflineIcon,
  AdminPanelSettings as AdminIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';

export default function ChatSidebar() {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const { projectId } = useParams();
  const { socket, getProjectOnlineUsers } = useSocket();
  const { isProjectAdmin } = useMembership();
  const user = JSON.parse(localStorage.getItem('user'));
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedAccessLevel, setSelectedAccessLevel] = useState('read_write');
  const [addLoading, setAddLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState('');

  const canManage = user?.username === 'su-admin' || isProjectAdmin(projectId);

  // Get project-specific online users
  const projectOnlineUsers = getProjectOnlineUsers(projectId);
  
  // Calculate online status using project-specific data
  const onlineStatus = {};
  const onlineCount = projectOnlineUsers.filter(user => user.status === 'online').length;
  
  if (Array.isArray(projectOnlineUsers)) {
    projectOnlineUsers.forEach(user => {
      onlineStatus[user.id] = user.status === 'online';
    });
  }

  // Fetch members
  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setError('');
    fetch(`/api/projects/${projectId}/chat/members`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Network response was not ok: ' + res.status);
        return res.json();
      })
      .then(data => {
        setMembers(Array.isArray(data.members) ? data.members : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('[ChatSidebar] fetch error:', err);
        setError(t('errors.fetchFailed'));
        setLoading(false);
      });
  }, [projectId]);

  // Fetch available users for add dialog
  useEffect(() => {
    if (!addDialogOpen || !canManage || !projectId) return;
    fetch(`/api/projects/${projectId}/chat/available-users`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setAllUsers(Array.isArray(data.users) ? data.users : []);
      })
      .catch(err => {
        console.error('Error fetching available users:', err);
        setAllUsers([]);
      });
  }, [addDialogOpen, canManage, projectId]);

  // Listen for real-time member updates
  useEffect(() => {
    const handleMemberAdd = (event) => {
      const { member } = event.detail;
      setMembers(prev => {
        // Check if member already exists
        const exists = prev.find(m => m.id === member.id);
        if (!exists) {
          return [...prev, member];
        }
        return prev;
      });
    };

    const handleMemberRemove = (event) => {
      const { userId } = event.detail;
      setMembers(prev => prev.filter(m => m.id !== userId));
    };

    window.addEventListener('chat:member:add', handleMemberAdd);
    window.addEventListener('chat:member:remove', handleMemberRemove);

    return () => {
      window.removeEventListener('chat:member:add', handleMemberAdd);
      window.removeEventListener('chat:member:remove', handleMemberRemove);
    };
  }, []);

  // Add member logic
  const handleAddMember = async () => {
    if (!selectedUser) return;
    setAddLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ 
          user_id: selectedUser,
          accessLevel: selectedAccessLevel 
        })
      });
      if (!res.ok) throw new Error('Failed to add member');
      
      // Get the added user info
      const data = await res.json();
      if (data.member) {
        setMembers(prev => {
          const exists = prev.find(m => m.id === data.member.id);
          if (!exists) {
            return [...prev, data.member];
          }
          return prev;
        });
      }
      
      setAddDialogOpen(false);
      setSelectedUser('');
      setSelectedAccessLevel('read_write');
    } catch (err) {
      console.error('Error adding member:', err);
    } finally {
      setAddLoading(false);
    }
  };

  // Remove member logic
  const handleRemoveMember = async (userId) => {
    setRemoveLoading(userId);
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/members/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!res.ok) throw new Error('Failed to remove member');
      
      // Remove from local state
      setMembers(prev => prev.filter(m => m.id !== userId));
    } catch (err) {
      console.error('Error removing member:', err);
    } finally {
      setRemoveLoading('');
    }
  };

  const totalCount = members.length;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Enhanced Header */}
      <Box 
        sx={{ 
          p: 3, 
          borderBottom: 2, 
          borderColor: 'divider',
          background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
          color: 'white',
          borderRadius: '12px 0 0 0',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <GroupIcon sx={{ fontSize: 28 }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {isFa ? 'اعضای چت' : 'Chat members'}
          </Typography>
          <Chip
            label={isFa ? `${totalCount} عضو` : `${totalCount} members`}
            sx={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: 'white',
              fontWeight: 600,
            }}
          />
          {onlineCount > 0 && (
            <Typography 
              variant="caption" 
              sx={{ 
                color: 'rgba(255,255,255,0.8)',
                fontSize: '0.7rem'
              }}
            >
              {onlineCount} {isFa ? 'آنلاین' : 'online'}
            </Typography>
          )}
        </Box>
        
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAddDialogOpen(true)}
            sx={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.3)',
              },
            }}
          >
            {isFa ? 'افزودن عضو' : 'Add member'}
          </Button>
        )}
      </Box>

      {/* Members List */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : members.length === 0 ? (
          <Box sx={{ textAlign: 'center', p: 3, color: 'text.secondary' }}>
            <PersonIcon sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
            <Typography variant="body2" component="div">
              {isFa ? 'هیچ عضوی در این چت وجود ندارد' : 'No members in this chat'}
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {members.map((member) => (
              <ListItem
                key={member.id}
                sx={{
                  mb: 1,
                  borderRadius: 2,
                  backgroundColor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    backgroundColor: 'action.hover',
                    transform: 'translateY(-1px)',
                    boxShadow: 2,
                  },
                }}
                secondaryAction={
                  canManage && member.username !== 'su-admin' && (
                    <IconButton
                      edge="end"
                      onClick={() => handleRemoveMember(member.id)}
                      disabled={removeLoading === member.id}
                      sx={{ color: 'error.main' }}
                    >
                      {removeLoading === member.id ? (
                        <CircularProgress size={20} />
                      ) : (
                        <RemoveIcon />
                      )}
                    </IconButton>
                  )
                }
              >
                <ListItemAvatar>
                  <Badge
                    overlap="circular"
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    variant="dot"
                    sx={{
                      '& .MuiBadge-dot': {
                        backgroundColor: onlineStatus[member.id] ? 'success.main' : 'grey.500',
                        width: 8,
                        height: 8,
                        border: '1px solid white',
                      },
                    }}
                  >
                    <Avatar
                      src={member.avatar}
                      alt={member.username}
                      sx={{ width: 40, height: 40 }}
                    >
                      {member.username?.charAt(0)?.toUpperCase() || 'U'}
                    </Avatar>
                  </Badge>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }} component="div">
                        {member.first_name && member.last_name 
                          ? `${member.first_name} ${member.last_name}`
                          : member.username}
                      </Typography>
                      {member.username === 'su-admin' && (
                        <Chip
                          label={isFa ? "سوپر ادمین" : "Super admin"}
                          size="small"
                          color="error"
                          sx={{ fontSize: '0.7rem' }}
                        />
                      )}
                    </Box>
                  }
                  secondary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="caption" color="text.secondary" component="div">
                        @{member.username}
                      </Typography>
                      {onlineStatus[member.id] && (
                        <Typography 
                          variant="caption" 
                          component="div"
                          sx={{ 
                            color: 'success.main',
                            fontSize: '0.6rem',
                            fontWeight: 600
                          }}
                        >
                          • {isFa ? 'آنلاین' : 'online'}
                        </Typography>
                      )}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </Box>

      {/* Add Member Dialog */}
      <Dialog 
        open={addDialogOpen} 
        onClose={() => setAddDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AddIcon />
            {isFa ? 'افزودن عضو جدید' : 'Add new member'}
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 3 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>{t('sectionManagement.selectUser')}</InputLabel>
              <Select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                label={t('sectionManagement.selectUser')}
              >
                {allUsers.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar src={user.avatar} sx={{ width: 32, height: 32 }}>
                        {user.username?.charAt(0)?.toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" component="div">
                          {user.first_name && user.last_name 
                            ? `${user.first_name} ${user.last_name}`
                            : user.username}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" component="div">
                          @{user.username}
                        </Typography>
                      </Box>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <FormControl fullWidth>
              <InputLabel>{t('sectionManagement.accessLevel')}</InputLabel>
              <Select
                value={selectedAccessLevel}
                onChange={(e) => setSelectedAccessLevel(e.target.value)}
                label={t('sectionManagement.accessLevel')}
              >
                <MenuItem value="read_only">{t('sectionManagement.readOnly')}</MenuItem>
                <MenuItem value="read_write">{t('sectionManagement.readWrite')}</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleAddMember}
            variant="contained"
            disabled={!selectedUser || addLoading}
            startIcon={addLoading ? <CircularProgress size={16} /> : <AddIcon />}
          >
            {addLoading ? t('common.loading') : (isFa ? 'افزودن' : 'Add')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 