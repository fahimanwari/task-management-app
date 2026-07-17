import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSocket } from '../context/SocketContext';
import { Avatar, Box, Typography, Fade } from '@mui/material';

export default function TypingIndicator() {
  const { t } = useTranslation();
  const { typingUsers } = useSocket();
  const user = JSON.parse(localStorage.getItem('user'));
  const otherTypingUsers = typingUsers.filter(u => u.id !== user?.id);

  if (!otherTypingUsers || otherTypingUsers.length === 0) return null;

  const names = otherTypingUsers.map(u => u.username);
  let typingMsg = '';
  if (names.length === 1) {
    typingMsg = t('chat.typingOne', { name: names[0] });
  } else if (names.length === 2) {
    typingMsg = t('chat.typingTwo', { name1: names[0], name2: names[1] });
  } else if (names.length > 2) {
    typingMsg = t('chat.typingMany', {
      name1: names[0],
      name2: names[1],
      count: names.length - 2,
    });
  }

  return (
    <Fade in={true}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          mb: 1,
          px: 2,
          py: 0.5,
          background: 'linear-gradient(90deg, #e3f2fd 0%, #bbdefb 100%)',
          borderRadius: 2,
          boxShadow: 1,
          minHeight: 36,
          position: 'relative',
          animation: 'typingPulse 1.5s infinite',
          '@keyframes typingPulse': {
            '0%': { boxShadow: '0 0 0 0 #90caf9' },
            '70%': { boxShadow: '0 0 0 8px #e3f2fd' },
            '100%': { boxShadow: '0 0 0 0 #90caf9' },
          },
        }}
      >
        {otherTypingUsers.map((typingUser) => (
          <Avatar
            key={typingUser.id}
            src={typingUser.avatar}
            alt={typingUser.username}
            sx={{ width: 24, height: 24, fontSize: 12, border: '2px solid #fff' }}
          >
            {typingUser.username?.charAt(0)?.toUpperCase() || 'U'}
          </Avatar>
        ))}
        <Typography variant="caption" color="primary" sx={{ fontWeight: 500, ml: 1 }}>
          {typingMsg}
        </Typography>
      </Box>
    </Fade>
  );
}
