import React from 'react';
import { Box, CircularProgress, Typography, Button, Fade, Fab } from '@mui/material';
import { KeyboardArrowDown as ArrowDownIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import MessageErrorBoundary from './MessageErrorBoundary';

export default function ChatMessages({
  loading, error, currentMessages, hasMore, handleLoadMore, loadingMore, atBottom, showScrollButton, unreadCount, searchActive, scrollToBottom, handleScroll,
  MessageItem, user, isProjectAdmin, handleEdit, handleDelete, handlePin, handleReply, handleReaction, editingId, editValue, setEditValue, handleEditSave, handleEditCancel
}) {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  return (
    <Box sx={{ flex: 1, overflow: 'hidden', position: 'relative', bgcolor: 'background.default' }} onScroll={handleScroll}>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', flexDirection: 'column', gap: 2 }}>
          <CircularProgress size={48} />
          <Typography variant="body1" color="text.secondary">{isFa ? 'در حال بارگذاری پیام‌ها...' : 'Loading messages...'}</Typography>
        </Box>
      ) : error ? (
        <Box sx={{ p: 4, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <Typography color="error" variant="h6">{error}</Typography>
          <Button variant="contained" onClick={() => window.location.reload()}>{isFa ? 'تلاش مجدد' : 'Retry'}</Button>
        </Box>
      ) : currentMessages.length === 0 ? (
        <Box sx={{ p: 4, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6" color="text.secondary">{isFa ? 'پیامی وجود ندارد' : 'No messages yet'}</Typography>
          <Typography variant="body2" color="text.secondary" component="div">{isFa ? 'اولین پیام را ارسال کنید تا گفتگو را شروع کنید' : 'Send the first message to start the conversation'}</Typography>
        </Box>
      ) : (
        <Box sx={{ height: '100%', overflowY: 'auto', p: 2 }}>
          {hasMore && (
            <Box sx={{ textAlign: 'center', p: 2 }}>
              <Button onClick={handleLoadMore} disabled={loadingMore} size="small" variant="outlined" sx={{ borderRadius: 2 }}>
                {loadingMore ? (isFa ? 'در حال بارگذاری...' : 'Loading...') : (isFa ? 'بارگذاری پیام‌های بیشتر' : 'Load more messages')}
              </Button>
            </Box>
          )}
          {currentMessages.map((msg) => (
            <MessageErrorBoundary key={msg.id}>
            <MessageItem
              message={msg}
              currentUser={user}
              isProjectAdmin={isProjectAdmin}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onPin={handlePin}
              onReply={handleReply}
              onReact={handleReaction}
              editingId={editingId}
              editValue={editValue}
              onEditChange={(e) => setEditValue(e.target.value)}
              onEditSave={handleEditSave}
              onEditCancel={handleEditCancel}
            />
            </MessageErrorBoundary>
          ))}
        </Box>
      )}
      <Fade in={showScrollButton}>
        <Fab size="medium" color="primary" onClick={() => scrollToBottom(true)} sx={{ position: 'absolute', bottom: 24, right: 24, boxShadow: 4, '&:hover': { boxShadow: 8, transform: 'scale(1.1)' }, transition: 'all 0.3s ease-in-out' }}>
          <ArrowDownIcon />
        </Fab>
      </Fade>
      {unreadCount > 0 && !atBottom && !searchActive && (
        <Button variant="contained" color="primary" onClick={() => scrollToBottom(true)} sx={{ position: 'absolute', bottom: 24, left: 24, minWidth: 'auto', px: 3, py: 1, borderRadius: 3, boxShadow: 4, '&:hover': { boxShadow: 8, transform: 'scale(1.05)' }, transition: 'all 0.3s ease-in-out' }}>
          {unreadCount} {isFa ? 'پیام جدید' : 'new messages'}
        </Button>
      )}
    </Box>
  );
} 