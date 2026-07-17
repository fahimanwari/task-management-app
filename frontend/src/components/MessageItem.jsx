import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  IconButton, 
  Tooltip, 
  Avatar,
  Menu,
  MenuItem,
  Chip,
  Badge,
  Fade,
  Zoom,
  Snackbar,
  Alert,
  TextField,
  Divider
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  PushPin as PinIcon,
  PushPinOutlined as UnpinIcon,
  Reply as ReplyIcon,
  MoreVert as MoreVertIcon,
  Download as DownloadIcon,
  Image as ImageIcon,
  InsertDriveFile as FileIcon,
  PictureAsPdf as PdfIcon,
  Description as DocumentIcon,
  TableChart as SpreadsheetIcon,
  Slideshow as PresentationIcon,
  Archive as ArchiveIcon,
  Code as CodeIcon,
  MusicNote as AudioIcon,
  VideoFile as VideoIcon,
  Settings as ExecutableIcon,
  ContentCopy as CopyIcon,
  ThumbUp as LikeIcon,
  Favorite as HeartIcon,
  EmojiEmotions as EmojiIcon,
  AccessTime as TimeIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

// Emoji reactions
const EMOJI_REACTIONS = [
  { emoji: '👍', label: 'Like', color: '#4CAF50' },
  { emoji: '❤️', label: 'Love', color: '#F44336' },
  { emoji: '😂', label: 'Laugh', color: '#FF9800' },
  { emoji: '😮', label: 'Wow', color: '#2196F3' },
  { emoji: '😢', label: 'Sad', color: '#9C27B0' },
  { emoji: '😡', label: 'Angry', color: '#FF5722' },
];

const MessageItem = ({ 
  message, 
  currentUser, 
  isProjectAdmin, 
  onEdit, 
  onDelete, 
  onPin, 
  onUnpin, 
  onReply,
  onReact,
  editingId,
  editValue,
  onEditChange,
  onEditSave,
  onEditCancel,
  chatAccess
}) => {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const [anchorEl, setAnchorEl] = useState(null);
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showCopySuccess, setShowCopySuccess] = useState(false);
  const [reactions, setReactions] = useState(message.reactions || {});

  const canEdit =
    (message.user_id === currentUser?.id ||
    currentUser?.username === 'su-admin' ||
    isProjectAdmin) &&
    chatAccess?.canEditMessages !== false;

  // Deletion is owner-only: even admins cannot delete other people's messages
  const canDelete =
    message.user_id === currentUser?.id &&
    chatAccess?.canEditMessages !== false;

  const canPin = 
    (currentUser?.username === 'su-admin' || 
    isProjectAdmin) &&
    chatAccess?.canPinMessages !== false;

  const isOwnMessage = message.user_id === currentUser?.id;
  const isEditing = editingId === message.id;

  // Validate and get user display information
  const getUserDisplayName = () => {
    if (message.user?.first_name && message.user?.last_name) {
      return `${message.user.first_name} ${message.user.last_name}`;
    }
    if (message.user?.username) {
      return message.user.username;
    }
    return isFa ? 'کاربر ناشناس' : 'Unknown user';
  };

  const getUserInitials = () => {
    if (message.user?.first_name && message.user?.last_name) {
      return `${message.user.first_name.charAt(0)}${message.user.last_name.charAt(0)}`.toUpperCase();
    }
    if (message.user?.username) {
      return message.user.username.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleCopyMessage = async () => {
    try {
      const textToCopy = message.content || '';
      await navigator.clipboard.writeText(textToCopy);
      setShowCopySuccess(true);
      setTimeout(() => setShowCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy message:', err);
    }
  };

  const handleFileDownload = async (fileUrl, filename) => {
    try {
      console.log('[MessageItem] Starting download for:', { fileUrl, filename });
      
      // Use the correct API endpoint path - the chat routes are mounted at /api
      const downloadUrl = `/api/download-file?url=${encodeURIComponent(fileUrl)}&filename=${encodeURIComponent(filename || 'download')}`;
      
      console.log('[MessageItem] Download URL:', downloadUrl);
      
      // Fetch the file with authentication token
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication token not found');
      }
      
      const response = await fetch(downloadUrl, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('[MessageItem] Download response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[MessageItem] Download error response:', errorData);
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      // Get the blob
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Enhanced filename extraction with better whitespace handling
      let fileName = filename;
      
      if (!fileName && fileUrl) {
        // Extract filename from URL
        const urlParts = fileUrl.split('/');
        const lastPart = urlParts[urlParts.length - 1];
        
        // If it's a secure filename, try to extract original name
        if (lastPart.includes('_')) {
          const parts = lastPart.split('_');
          if (parts.length >= 4) {
            // Format: userId_timestamp_random_originalname.ext
            const originalPart = parts.slice(3).join('_');
            if (originalPart && originalPart !== 'undefined') {
              fileName = decodeURIComponent(originalPart);
            }
          }
        }
        
        // Final fallback
        if (!fileName) {
          fileName = decodeURIComponent(lastPart) || 'download';
        }
      }
      
      // Clean up filename for download
      fileName = fileName.replace(/[<>:"/\\|?*]/g, '_');
      
      link.download = fileName;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('[MessageItem] File downloaded successfully:', fileName);
    } catch (error) {
      console.error('[MessageItem] Download failed:', error);
      
      // Show user-friendly error message
      alert(`${isFa ? 'خطا در دانلود فایل' : 'File download failed'}: ${error.message}`);
      
      // Enhanced fallback with authentication
      try {
        const token = localStorage.getItem('token');
        if (token) {
          // Try direct file access with authentication
          const filename = fileUrl.split('/').pop(); // Extract filename from URL
          const directDownloadUrl = `/api/file/${encodeURIComponent(filename)}`;
          console.log('[MessageItem] Trying direct file download:', directDownloadUrl);
          
          const response = await fetch(directDownloadUrl, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename || 'download';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            console.log('[MessageItem] Direct file download successful');
            return;
          } else {
            console.error('[MessageItem] Direct file download failed:', response.status);
          }
          
          // If direct download fails, try the original fallback
          const fullUrl = fileUrl.startsWith('http') ? fileUrl : `${window.location.origin}${fileUrl}`;
          console.log('[MessageItem] Trying fallback download:', fullUrl);
          
          // Create a form to submit with authentication
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = '/api/download-file';
          form.target = '_blank';
          
          const urlInput = document.createElement('input');
          urlInput.type = 'hidden';
          urlInput.name = 'url';
          urlInput.value = fileUrl;
          
          const filenameInput = document.createElement('input');
          filenameInput.type = 'hidden';
          filenameInput.name = 'filename';
          filenameInput.value = filename || 'download';
          
          const tokenInput = document.createElement('input');
          tokenInput.type = 'hidden';
          tokenInput.name = 'token';
          tokenInput.value = token;
          
          form.appendChild(urlInput);
          form.appendChild(filenameInput);
          form.appendChild(tokenInput);
          
          document.body.appendChild(form);
          form.submit();
          document.body.removeChild(form);
        } else {
          console.error('[MessageItem] No authentication token available for fallback');
        }
      } catch (fallbackError) {
        console.error('[MessageItem] Fallback download also failed:', fallbackError);
      }
    }
  };

  const handleReaction = (emoji) => {
    const userId = currentUser?.id;
    if (!userId) return;

    setReactions(prev => {
      const newReactions = { ...prev };
      if (newReactions[emoji]) {
        if (newReactions[emoji].includes(userId)) {
          // Remove reaction
          newReactions[emoji] = newReactions[emoji].filter(id => id !== userId);
          if (newReactions[emoji].length === 0) {
            delete newReactions[emoji];
          }
        } else {
          // Add reaction
          newReactions[emoji] = [...newReactions[emoji], userId];
        }
      } else {
        // Create new reaction
        newReactions[emoji] = [userId];
      }
      return newReactions;
    });

    if (onReact) {
      onReact(message.id, emoji);
    }
  };

  const getFileIcon = (filename, mimetype) => {
    // Images
    if (mimetype?.startsWith('image/')) return <ImageIcon />;
    
    // Documents
    if (mimetype === 'application/pdf') return <PdfIcon />;
    if (mimetype?.includes('word')) return <DocumentIcon />;
    if (mimetype?.includes('excel') || mimetype?.includes('spreadsheet')) return <SpreadsheetIcon />;
    if (mimetype?.includes('powerpoint') || mimetype?.includes('presentation')) return <PresentationIcon />;
    if (mimetype === 'application/rtf') return <DocumentIcon />;
    if (mimetype?.includes('opendocument')) return <DocumentIcon />;
    
    // Archives
    if (mimetype?.includes('zip') || mimetype?.includes('rar') || mimetype?.includes('7z') || 
        mimetype?.includes('tar') || mimetype?.includes('gzip') || mimetype?.includes('bzip')) return <ArchiveIcon />;
    
    // Text and Code files
    if (mimetype?.startsWith('text/')) {
      // Check for code files in text/ mimetype
      if (mimetype?.includes('javascript') || mimetype?.includes('python') || 
          mimetype?.includes('java') || mimetype?.includes('c++') || 
          mimetype?.includes('php') || mimetype?.includes('sql')) {
        return <CodeIcon />;
      }
      return <DocumentIcon />;
    }
    
    // Code files with specific MIME types
    if (mimetype?.includes('python') || mimetype?.includes('java') || mimetype?.includes('c++') || 
        mimetype?.includes('php') || mimetype?.includes('sql') || mimetype?.includes('javascript')) return <CodeIcon />;
    
    // Media files
    if (mimetype?.startsWith('audio/')) return <AudioIcon />;
    if (mimetype?.startsWith('video/')) return <VideoIcon />;
    
    // Executables
    if (mimetype?.includes('executable') || mimetype?.includes('msdownload') || mimetype?.includes('msi')) return <ExecutableIcon />;
    
    // Check file extension for application/octet-stream files
    if (mimetype === 'application/octet-stream' && filename) {
      const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
      if (['.exe', '.msi', '.app', '.dmg', '.deb', '.rpm'].includes(ext)) return <ExecutableIcon />;
      if (['.js', '.py', '.java', '.cpp', '.c', '.h', '.html', '.css', '.php', '.sql', '.sh', '.bat'].includes(ext)) return <CodeIcon />;
      if (['.zip', '.rar', '.7z', '.tar', '.gz', '.bz2'].includes(ext)) return <ArchiveIcon />;
      if (['.txt', '.log', '.md', '.json', '.xml', '.csv', '.yml', '.yaml', '.ini', '.conf', '.cfg'].includes(ext)) return <DocumentIcon />;
    }
    
    return <FileIcon />;
  };

  const renderMessageContent = (content) => {
    if (!content) return null;
    
    // Improved mention regex to handle Persian characters and better username patterns
    const regex = /(@[a-zA-Z0-9_\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF.-]+)/g;
    const parts = content.split(regex);
    
    return parts.map((part, i) => {
      if (regex.test(part)) {
        const isMentioned = part === `@${currentUser?.username}`;
        const username = part.substring(1); // Remove @ symbol
        
        return (
          <Chip
            key={i}
            label={part}
            size="small"
            color={isMentioned ? "error" : "primary"}
            variant={isMentioned ? "filled" : "outlined"}
            sx={{ 
              mx: 0.5,
              cursor: 'pointer',
              ...(isMentioned && {
                backgroundColor: 'error.main',
                color: 'error.contrastText',
                fontWeight: 'bold',
                animation: 'pulse 2s infinite',
                '@keyframes pulse': {
                  '0%': { transform: 'scale(1)' },
                  '50%': { transform: 'scale(1.05)' },
                  '100%': { transform: 'scale(1)' },
                },
              }),
              '&:hover': {
                backgroundColor: isMentioned ? 'error.dark' : 'primary.light',
                transform: 'scale(1.05)',
              },
            }}
            onClick={() => {
              // Handle mention click - could open user profile or search
              console.log(`Clicked on mention: ${username}`);
            }}
          />
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('fa-IR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return date.toLocaleDateString('fa-IR', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  const getFullTimestamp = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleString('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getReactionCount = (emoji) => {
    return reactions[emoji]?.length || 0;
  };

  const hasUserReacted = (emoji) => {
    return reactions[emoji]?.includes(currentUser?.id) || false;
  };

  // Keyboard handler for action buttons
  const handleKeyAction = (e, action) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  // Deleted messages render as a neutral placeholder so everyone can see
  // that a message existed and was removed
  if (message.deleted_at) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1.5,
          my: 1,
          borderRadius: 3,
          border: '1px dashed',
          borderColor: 'divider',
          backgroundColor: 'action.hover',
          opacity: 0.7,
        }}
      >
        <DeleteIcon fontSize="small" sx={{ color: 'text.disabled' }} />
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          {isFa ? 'این پیام حذف شد' : 'This message was deleted'}
        </Typography>
        <Typography variant="caption" color="text.disabled" sx={{ ml: 'auto' }}>
          {getUserDisplayName()} · {formatTime(message.created_at)}
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          p: 2,
          borderRadius: 3,
          backgroundColor: isOwnMessage ? 'primary.light' : 'background.paper',
          border: '1px solid',
          borderColor: isOwnMessage ? 'primary.main' : 'divider',
          position: 'relative',
          margin: '8px 0',
          boxShadow: isOwnMessage ? '0 4px 12px rgba(25, 118, 210, 0.15)' : '0 2px 8px rgba(0, 0, 0, 0.08)',
          transition: 'all 0.3s ease-in-out',
          '&:hover': {
            backgroundColor: isOwnMessage ? 'primary.light' : 'action.hover',
            boxShadow: isOwnMessage ? '0 6px 16px rgba(25, 118, 210, 0.2)' : '0 4px 12px rgba(0, 0, 0, 0.12)',
            transform: 'translateY(-1px)',
            '& .message-actions': {
              opacity: 1,
              transform: 'translateX(0) translateY(-50%)',
            },
            '& .message-reactions': {
              opacity: 1,
              transform: 'translateY(0)',
            },
          },
        }}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
        role="listitem"
        aria-label={`${isFa ? 'پیام از' : 'Message from'} ${message.user?.username}`}
        tabIndex={0}
      >
        {/* Enhanced Avatar */}
        <Avatar
          src={message.user?.avatar}
          sx={{ 
            width: 40, 
            height: 40, 
            fontSize: '1rem',
            fontWeight: 600,
            bgcolor: isOwnMessage ? 'primary.main' : 'secondary.main',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            border: '2px solid',
            borderColor: isOwnMessage ? 'primary.dark' : 'secondary.dark',
          }}
          aria-label={`${isFa ? 'آواتار' : 'Avatar of'} ${getUserDisplayName()}`}
        >
          {getUserInitials()}
        </Avatar>

        {/* Enhanced Message Content */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* Reply Context - Show if this message is a reply */}
          {message.reply_to && (
            <Box sx={{ 
              mb: 1, 
              p: 1, 
              backgroundColor: 'action.hover', 
              borderRadius: 1,
              borderLeft: '3px solid',
              borderColor: 'primary.main',
              fontSize: '0.8rem',
              color: 'text.secondary'
            }}>
              <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <ReplyIcon fontSize="small" />
                {isFa ? 'پاسخ به' : 'Reply to'} {message.reply_to_user?.username || (isFa ? 'کاربر' : 'user')}
              </Typography>
            </Box>
          )}
          
          {/* Enhanced Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
            <Typography
              variant="subtitle1"
              component="div"
              sx={{ 
                fontWeight: 700,
                color: 'text.primary',
                fontSize: '0.95rem',
              }}
              aria-label={`${isFa ? 'نام کاربر' : 'Username'}: ${getUserDisplayName()}`}
            >
              {getUserDisplayName()}
            </Typography>
            
            {/* Enhanced user info chips */}
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {message.user?.department && (
                <Chip
                  label={message.user.department}
                  size="small"
                  sx={{ 
                    height: 20, 
                    fontSize: '0.7rem',
                    backgroundColor: 'rgba(25, 118, 210, 0.1)',
                    color: 'primary.main'
                  }}
                />
              )}
              {message.user?.position && (
                <Chip
                  label={message.user.position}
                  size="small"
                  sx={{ 
                    height: 20, 
                    fontSize: '0.7rem',
                    backgroundColor: 'rgba(156, 39, 176, 0.1)',
                    color: 'secondary.main'
                  }}
                />
              )}
            </Box>
            
            <Tooltip title={getFullTimestamp(message.created_at)} arrow>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <TimeIcon fontSize="small" sx={{ fontSize: '0.8rem', opacity: 0.7 }} />
                <Typography
                  variant="caption"
                  component="div"
                  sx={{ 
                    color: 'text.secondary',
                    fontSize: '0.8rem',
                    opacity: 0.8,
                  }}
                  aria-label={`${isFa ? 'زمان ارسال' : 'Sent at'}: ${getFullTimestamp(message.created_at)}`}
                >
                  {formatTime(message.created_at)}
                </Typography>
              </Box>
            </Tooltip>
            
            {message.edited_at && (
              <Tooltip title={`${isFa ? 'ویرایش شده در' : 'Edited at'} ${getFullTimestamp(message.edited_at)}`} arrow>
                <Typography
                  variant="caption"
                  component="div"
                  sx={{ 
                    color: 'text.secondary',
                    fontSize: '0.75rem',
                    fontStyle: 'italic',
                    cursor: 'help',
                    opacity: 0.7,
                  }}
                  aria-label={`${isFa ? 'ویرایش شده در' : 'Edited at'} ${getFullTimestamp(message.edited_at)}`}
                >
                  ({isFa ? 'ویرایش شده' : 'edited'})
                </Typography>
              </Tooltip>
            )}
          </Box>

          {/* Enhanced Message Body */}
          <Box sx={{ mb: 1.5 }} aria-live="polite" aria-atomic="true">
            {isEditing ? (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <TextField
                  value={editValue}
                  onChange={onEditChange}
                  fullWidth
                  variant="outlined"
                  size="small"
                  autoFocus
                  aria-label={isFa ? "ویرایش پیام" : "Edit message"}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      backgroundColor: 'background.paper',
                    },
                  }}
                />
                <IconButton
                  size="small"
                  onClick={() => onEditSave(message)}
                  sx={{ 
                    color: 'success.main',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    '&:hover': {
                      backgroundColor: 'rgba(76, 175, 80, 0.2)',
                    },
                  }}
                  aria-label={isFa ? "ذخیره ویرایش" : "Save edit"}
                  tabIndex={0}
                  onKeyDown={e => handleKeyAction(e, () => onEditSave(message))}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={onEditCancel}
                  sx={{ 
                    color: 'error.main',
                    backgroundColor: 'rgba(244, 67, 54, 0.1)',
                    '&:hover': {
                      backgroundColor: 'rgba(244, 67, 54, 0.2)',
                    },
                  }}
                  aria-label={isFa ? "لغو ویرایش" : "Cancel edit"}
                  tabIndex={0}
                  onKeyDown={e => handleKeyAction(e, onEditCancel)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
            ) : (
              <Typography
                variant="body1"
                component="div"
                sx={{
                  color: 'text.primary',
                  wordBreak: 'break-word',
                  lineHeight: 1.6,
                  fontSize: '0.95rem',
                }}
                aria-label={isFa ? "متن پیام" : "Message text"}
              >
                {renderMessageContent(message.content)}
              </Typography>
            )}
          </Box>

          {/* Enhanced File Attachments */}
          {message.type === 'image' && message.file_url && (
            <Box sx={{ mb: 1.5 }}>
              <img
                src={message.file_url}
                alt={isFa ? "پیوست تصویری" : "Image attachment"}
                style={{
                  maxWidth: '250px',
                  maxHeight: '180px',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                  transition: 'all 0.3s ease-in-out',
                }}
                onClick={() => window.open(message.file_url, '_blank')}
                tabIndex={0}
                aria-label={isFa ? "مشاهده تصویر پیوست" : "View image attachment"}
                onKeyDown={e => handleKeyAction(e, () => window.open(message.file_url, '_blank'))}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'scale(1.02)';
                  e.target.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'scale(1)';
                  e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
                }}
              />
            </Box>
          )}

          {message.type === 'file' && message.file_url && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 2,
                borderRadius: 2,
                backgroundColor: 'action.hover',
                cursor: 'pointer',
                border: '1px solid',
                borderColor: 'divider',
                transition: 'all 0.3s ease-in-out',
                '&:hover': {
                  backgroundColor: 'action.selected',
                  transform: 'translateX(4px)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                },
              }}
              onClick={() => handleFileDownload(message.file_url, message.original_filename)}
              tabIndex={0}
              aria-label={isFa ? "دانلود فایل پیوست" : "Download attachment"}
              onKeyDown={e => handleKeyAction(e, () => handleFileDownload(message.file_url, message.original_filename))}
            >
              <Box sx={{ 
                p: 1, 
                borderRadius: 1, 
                backgroundColor: 'background.paper',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {getFileIcon(message.original_filename || message.file_url, message.mimetype)}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.5 }}>
                  {(() => {
                    // Enhanced filename display with better fallbacks
                    let displayName = message.original_filename;
                    
                    if (!displayName && message.file_url) {
                      // Extract filename from URL
                      const urlParts = message.file_url.split('/');
                      const lastPart = urlParts[urlParts.length - 1];
                      
                      // If it's a secure filename, try to extract original name
                      if (lastPart.includes('_')) {
                        const parts = lastPart.split('_');
                        if (parts.length >= 4) {
                          // Format: userId_timestamp_random_originalname.ext
                          const originalPart = parts.slice(3).join('_');
                          // Decode the original filename
                          try {
                            displayName = decodeURIComponent(originalPart);
                          } catch (e) {
                            displayName = originalPart;
                          }
                        } else {
                          displayName = lastPart;
                        }
                      } else {
                        displayName = lastPart;
                      }
                    }
                    
                    return displayName || (isFa ? 'فایل پیوست' : 'Attached file');
                  })()}
                </Typography>
                {message.file_size && (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {(() => {
                      const formatFileSize = (bytes) => {
                        if (!bytes || bytes === 0) return '0 B';
                        
                        const k = 1024;
                        const sizes = ['B', 'KB', 'MB', 'GB'];
                        const i = Math.floor(Math.log(bytes) / Math.log(k));
                        
                        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
                      };
                      
                      return formatFileSize(message.file_size);
                    })()}
                  </Typography>
                )}
              </Box>
              <DownloadIcon fontSize="small" sx={{ color: 'primary.main' }} />
            </Box>
          )}

          {/* Enhanced Reactions Display */}
          {Object.keys(reactions).length > 0 && (
            <Box sx={{ display: 'flex', gap: 0.5, mt: 1.5, flexWrap: 'wrap' }}>
              {Object.entries(reactions).map(([emoji, users]) => (
                <Chip
                  key={emoji}
                  label={`${emoji} ${users.length}`}
                  size="small"
                  variant="outlined"
                  sx={{
                    fontSize: '0.8rem',
                    height: 24,
                    backgroundColor: hasUserReacted(emoji) ? 'action.selected' : 'transparent',
                    borderColor: hasUserReacted(emoji) ? 'primary.main' : 'divider',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      backgroundColor: 'action.hover',
                      transform: 'scale(1.05)',
                    },
                  }}
                  onClick={() => handleReaction(emoji)}
                  tabIndex={0}
                  aria-label={`${isFa ? 'واکنش' : 'Reaction'} ${emoji}`}
                  onKeyDown={e => handleKeyAction(e, () => handleReaction(emoji))}
                />
              ))}
            </Box>
          )}
        </Box>

        {/* Clean Single Menu Button - Replaces Multiple Action Buttons */}

      <Box
          className="message-actions"
          sx={{
            opacity: showActions ? 1 : 0.3,
            transform: 'translateY(-50%)',
            transition: 'all 0.3s ease-in-out',
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
            position: 'absolute',
            left: 8,
            top: '50%',
            zIndex: 10,
            '&:hover': {
              opacity: 1,
            },
          }}
          role="group"
          aria-label={isFa ? "عملیات پیام" : "Message actions"}
        >
          <Tooltip title={isFa ? "عملیات پیام" : "Message actions"} arrow>
            <IconButton
              size="small"
              onClick={handleMenuOpen}
              sx={{ 
                color: 'action.active',
                backgroundColor: 'rgba(0, 0, 0, 0.05)',
                '&:hover': {
                  backgroundColor: 'rgba(0, 0, 0, 0.1)',
                  transform: 'scale(1.1)',
                },
                transition: 'all 0.2s ease-in-out',
              }}
              aria-label={isFa ? "عملیات پیام" : "Message actions"}
              tabIndex={0}
              onKeyDown={e => handleKeyAction(e, handleMenuOpen)}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Fixed Reactions Popup */}
        <Fade in={showReactions}>
          <Box
            className="message-reactions"
            sx={{
              position: 'absolute',
              bottom: '100%',
              left: 0,
              mb: 1,
              p: 1.5,
              backgroundColor: 'background.paper',
              borderRadius: 3,
              boxShadow: 8,
              border: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              gap: 0.5,
              opacity: showReactions ? 1 : 0,
              transform: showReactions ? 'translateY(0)' : 'translateY(10px)',
              transition: 'all 0.3s ease-in-out',
              zIndex: 20,
              backdropFilter: 'blur(10px)',
            }}
          >
            {EMOJI_REACTIONS.map((reaction) => (
              <Tooltip key={reaction.emoji} title={reaction.label} arrow>
                <IconButton
                  size="small"
                  onClick={() => {
                    handleReaction(reaction.emoji);
                    setShowReactions(false);
                  }}
                  sx={{
                    fontSize: '1.3rem',
                    p: 0.5,
                    borderRadius: 2,
                    '&:hover': {
                      backgroundColor: 'action.hover',
                      transform: 'scale(1.2)',
                    },
                    transition: 'all 0.2s ease-in-out',
                  }}
                >
                  {reaction.emoji}
                </IconButton>
              </Tooltip>
            ))}
          </Box>
        </Fade>

        {/* Enhanced Dropdown Menu with All Actions */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'left',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'left',
          }}
          PaperProps={{
            sx: {
              borderRadius: 2,
              boxShadow: 8,
              border: '1px solid',
              borderColor: 'divider',
              minWidth: 200,
            }
          }}
        >
          {/* Reply Action */}
          <MenuItem 
            onClick={() => { onReply(message); handleMenuClose(); }}
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1,
              py: 1.5,
              '&:hover': {
                backgroundColor: 'action.hover',
              },
            }}
          >
            <ReplyIcon fontSize="small" sx={{ color: 'primary.main' }} />
            <Typography variant="body2">{isFa ? "پاسخ" : "Reply"}</Typography>
          </MenuItem>

          {/* Copy Action */}
          <MenuItem 
            onClick={() => { handleCopyMessage(); handleMenuClose(); }}
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1,
              py: 1.5,
              '&:hover': {
                backgroundColor: 'action.hover',
              },
            }}
          >
            <CopyIcon fontSize="small" sx={{ color: 'info.main' }} />
            <Typography variant="body2">{isFa ? "کپی کردن" : "Copy"}</Typography>
          </MenuItem>

          {/* Edit Action - Only for own messages or admins */}
          {canEdit && !isEditing && (
            <MenuItem 
              onClick={() => { onEdit(message); handleMenuClose(); }}
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                py: 1.5,
                '&:hover': {
                  backgroundColor: 'action.hover',
                },
              }}
            >
              <EditIcon fontSize="small" sx={{ color: 'warning.main' }} />
              <Typography variant="body2">{isFa ? "ویرایش" : "Edit"}</Typography>
            </MenuItem>
          )}

          {/* Pin Action - Only for admins */}
          {canPin && (
            <MenuItem 
              onClick={() => { onPin(message); handleMenuClose(); }}
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                py: 1.5,
                '&:hover': {
                  backgroundColor: 'action.hover',
                },
              }}
            >
              <PinIcon fontSize="small" sx={{ color: 'warning.main' }} />
              <Typography variant="body2">{isFa ? "پین کردن" : "Pin"}</Typography>
            </MenuItem>
          )}

          {/* Reactions Action */}
          <MenuItem 
            onClick={() => { setShowReactions(true); handleMenuClose(); }}
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1,
              py: 1.5,
              '&:hover': {
                backgroundColor: 'action.hover',
              },
            }}
          >
            <EmojiIcon fontSize="small" sx={{ color: 'success.main' }} />
            <Typography variant="body2">{isFa ? "واکنش" : "React"}</Typography>
          </MenuItem>

          {/* Divider before destructive actions */}
          <Divider sx={{ my: 1 }} />

          {/* Delete Action - owner only */}
          {canDelete && (
            <MenuItem 
              onClick={() => { onDelete(message); handleMenuClose(); }}
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                py: 1.5,
                color: 'error.main',
                '&:hover': {
                  backgroundColor: 'error.light',
                  color: 'error.contrastText',
                },
              }}
            >
              <DeleteIcon fontSize="small" />
              <Typography variant="body2">{t('dialog.delete')}</Typography>
            </MenuItem>
          )}
        </Menu>
      </Box>

      {/* Enhanced Copy Success Notification */}
      <Snackbar
        open={showCopySuccess}
        autoHideDuration={2000}
        onClose={() => setShowCopySuccess(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setShowCopySuccess(false)} 
          severity="success" 
          sx={{ 
            width: '100%',
            borderRadius: 2,
            boxShadow: 3,
          }}
        >
          {isFa ? 'پیام کپی شد!' : 'Message copied!'}
        </Alert>
      </Snackbar>
    </>
  );
};

export default MessageItem; 