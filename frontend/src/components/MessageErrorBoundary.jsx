import React from 'react';
import { Box, Typography } from '@mui/material';
import i18n from '../i18n';

// Catches render errors inside a single chat message so one broken message
// cannot unmount the whole app (React removes the entire tree on an
// uncaught render error).
class MessageErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[MessageErrorBoundary] Failed to render message:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ px: 2, py: 1, opacity: 0.6 }}>
          <Typography variant="caption" color="text.secondary">
            {(i18n.language || 'fa').startsWith('fa') ? 'نمایش این پیام ممکن نیست' : 'This message cannot be displayed'}
          </Typography>
        </Box>
      );
    }
    return this.props.children;
  }
}

export default MessageErrorBoundary;
