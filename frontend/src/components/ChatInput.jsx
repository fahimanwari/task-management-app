import React from 'react';
import { Box, TextField, IconButton, Tooltip, Zoom, CircularProgress, Button, Avatar, Typography } from '@mui/material';
import { Reply as ReplyIcon, Clear as ClearIcon, AttachFile as AttachFileIcon, Send as SendIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../i18n/LanguageContext';
import FileUploadPreview from './FileUploadPreview';

// File type whitelist for uploads
const FILE_TYPE_WHITELIST = [
  // Images
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff',
  
  // Documents - Microsoft Office
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  
  // Documents - OpenDocument
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
  'application/vnd.oasis.opendocument.presentation',
  
  // Documents - Rich Text
  'application/rtf',
  
  // Text Files
  'text/plain', 'text/csv', 'text/html', 'text/css', 'text/javascript',
  'application/json', 'application/xml', 'text/xml',
  'application/x-yaml', 'text/yaml',
  
  // Code Files
  'text/x-python', 'text/x-java-source', 'text/x-c++src', 'text/x-php',
  'application/sql', 'text/x-sql',
  
  // Archives
  'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed',
  'application/x-tar', 'application/gzip', 'application/x-bzip2',
  
  // Media Files
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg',
  'video/mp4', 'video/avi', 'video/quicktime', 'video/x-msvideo',
  
  // Executables and Installers
  'application/x-msdownload', 'application/x-msi',
  'application/x-executable', 'application/x-apple-diskimage',
  
  // Generic fallback
  'application/octet-stream'
];

export default function ChatInput({
  replyToMessage, setReplyToMessage, input, setInput, handleInputChange, handleKeyDown, isInputFocused, setIsInputFocused, connected, sending, isSuperAdmin, inputRef, MAX_INPUT_ROWS, handleSend, fileInputRef, handleFileChange, file, handleClearInput, fileError, uploading, uploadProgress, handleRetryUpload, showMentionSuggestions, mentionSuggestions, mentionSearchTerm, setShowMentionSuggestions, setMentionSuggestions, projectUsers, user, TypingIndicator, emitStoppedTyping, emitPresenceUpdate, projectId, chatAccess
}) {
  const { t } = useTranslation();
  const { dir } = useLanguage();
  const isReadOnly = chatAccess?.accessLevel === 'read_only' || !chatAccess?.canSendMessages;
  
  return (
    <Box sx={{ p: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
      {/* Read-only access warning - more compact */}
      {isReadOnly && (
        <Box sx={{ 
          mb: 1, 
          p: 1, 
          backgroundColor: 'warning.light', 
          borderRadius: 1.5, 
          border: '1px solid', 
          borderColor: 'warning.main',
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <Typography variant="caption" color="warning.dark" sx={{ fontWeight: 500, fontSize: '0.75rem' }}>
            🔒 {t('chat.readOnlyAccess')}
          </Typography>
        </Box>
      )}
      {/* Reply to message - more compact */}
      {replyToMessage && (
        <Box sx={{ mb: 1, p: 1, backgroundColor: 'primary.light', borderRadius: 1.5, border: '1px solid', borderColor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ReplyIcon fontSize="small" color="primary" />
            <Typography variant="caption" color="primary.main" sx={{ fontSize: '0.75rem' }}>
              {t('chat.replyTo')} {replyToMessage.user?.username || t('chat.user')}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setReplyToMessage(null)} sx={{ color: 'primary.main', padding: '2px' }}>
            <ClearIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
      <form onSubmit={handleSend}>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end' }}>
          <Box sx={{ flex: 1, position: 'relative' }}>
            <TextField
              ref={inputRef}
              fullWidth
              multiline
              minRows={1}
              maxRows={MAX_INPUT_ROWS}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsInputFocused(true)}
              onBlur={(e) => {
                setIsInputFocused(false);
                if (connected && projectId && user) {
                  emitStoppedTyping(projectId, user.id);
                  emitPresenceUpdate(projectId, 'online');
                }
              }}
              placeholder={isReadOnly ? t('chat.noSendAccess') : t('chat.placeholder')}
              disabled={isReadOnly || ((!connected || sending) && !isSuperAdmin)}
              variant="outlined"
              size="small"
              sx={{ 
                direction: dir,
                '& .MuiOutlinedInput-root': { 
                  borderRadius: 2, 
                  transition: 'all 0.3s ease-in-out', 
                  backgroundColor: 'background.paper', 
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)', 
                  '&:hover': { boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)' }, 
                  ...(isInputFocused && { boxShadow: '0 0 0 3px rgba(25, 118, 210, 0.2), 0 4px 12px rgba(0, 0, 0, 0.15)' }) 
                } 
              }}
            />
            {/* Mention Suggestions */}
            {showMentionSuggestions && mentionSuggestions.length > 0 && (
              <Box sx={{ position: 'absolute', bottom: '100%', left: 0, right: 0, backgroundColor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 2, boxShadow: 3, maxHeight: 200, overflow: 'auto', zIndex: 1000, mb: 1 }}>
                {mentionSuggestions.map((user, index) => (
                  <Box
                    key={user.id}
                    sx={{ p: 1.5, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 1, '&:hover': { backgroundColor: 'action.hover' }, borderBottom: index < mentionSuggestions.length - 1 ? '1px solid' : 'none', borderColor: 'divider' }}
                    onClick={() => {
                      const beforeMention = input.substring(0, input.lastIndexOf('@'));
                      const afterMention = input.substring(input.lastIndexOf('@') + mentionSearchTerm.length + 1);
                      setInput(`${beforeMention}@${user.username} ${afterMention}`);
                      setShowMentionSuggestions(false);
                      setMentionSuggestions([]);
                      if (inputRef.current) {
                        inputRef.current.focus();
                      }
                    }}
                  >
                    <Avatar src={user.avatar} sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                      {user.username?.charAt(0)?.toUpperCase() || 'U'}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.username}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        @{user.username}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
            {/* Keyboard shortcuts hint - more compact */}
            <Box sx={{ position: 'absolute', bottom: -20, left: 0, fontSize: '0.7rem', color: 'text.secondary', opacity: isInputFocused ? 0.7 : 0, transition: 'opacity 0.3s ease-in-out', backgroundColor: 'background.paper', px: 0.5, py: 0.25, borderRadius: 0.5, boxShadow: 1 }}>
              {t('chat.sendShortcut')}
            </Box>
          </Box>
          <input
            ref={fileInputRef}
            type="file"
            accept={FILE_TYPE_WHITELIST.join(',') + ',.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,.zip,.rar,.7z,.exe,.msi,.js,.py,.java,.cpp,.html,.css,.php,.sql,.json,.xml,.mp3,.mp4,.avi,.wav,.rtf,.odt,.ods,.odp,.tar,.gz,.bz2,.log,.md,.ini,.conf,.cfg,.dat,.bin,.db,.sqlite,.sh,.bat,.deb,.rpm,.app,.dmg'}
            onChange={handleFileChange}
            style={{ display: 'none' }}
            disabled={isReadOnly || !connected || sending}
          />
          <Tooltip title={isReadOnly ? t('chat.noUploadAccess') : t('chat.addFile')} arrow>
            <span>
              <IconButton 
                onClick={() => fileInputRef.current?.click()} 
                disabled={isReadOnly || !connected || sending} 
                color="primary" 
                sx={{ 
                  backgroundColor: isReadOnly ? 'rgba(0, 0, 0, 0.1)' : 'rgba(25, 118, 210, 0.1)', 
                  '&:hover': { 
                    backgroundColor: isReadOnly ? 'rgba(0, 0, 0, 0.1)' : 'rgba(25, 118, 210, 0.2)', 
                    transform: isReadOnly ? 'none' : 'scale(1.1)' 
                  }, 
                  transition: 'all 0.3s ease-in-out' 
                }}
              >
                <AttachFileIcon />
              </IconButton>
            </span>
          </Tooltip>
          {input.trim() && !isReadOnly && (
            <Tooltip title={t('chat.clear')} arrow>
              <span>
                <IconButton onClick={handleClearInput} disabled={!connected || sending} color="default" size="small" sx={{ backgroundColor: 'rgba(0, 0, 0, 0.1)', '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.2)' } }}>
                  <ClearIcon />
                </IconButton>
              </span>
            </Tooltip>
          )}
          <Zoom in={(input.trim() || file) && !isReadOnly}>
            <Tooltip title={isReadOnly ? t('chat.noSendAccess') : t('chat.send')} arrow>
              <span>
                <IconButton 
                  type="submit" 
                  disabled={isReadOnly || ((!connected || sending || (!input.trim() && !file)) && !isSuperAdmin)} 
                  color="primary" 
                  sx={{ 
                    backgroundColor: isReadOnly ? 'action.disabledBackground' : 'primary.main', 
                    color: isReadOnly ? 'action.disabled' : 'white', 
                    width: 40, 
                    height: 40, 
                    boxShadow: isReadOnly ? 'none' : 2, 
                    '&:hover': { 
                      backgroundColor: isReadOnly ? 'action.disabledBackground' : 'primary.dark', 
                      boxShadow: isReadOnly ? 'none' : 4, 
                      transform: isReadOnly ? 'none' : 'scale(1.05)' 
                    }, 
                    '&:disabled': { 
                      backgroundColor: 'action.disabledBackground', 
                      color: 'action.disabled', 
                      boxShadow: 'none', 
                      transform: 'none' 
                    }, 
                    transition: 'all 0.3s ease-in-out' 
                  }}
                >
                  {sending ? <CircularProgress size={24} color="inherit" /> : <SendIcon />}
                </IconButton>
              </span>
            </Tooltip>
          </Zoom>
        </Box>
      </form>
      {file && (
        <FileUploadPreview file={file} onRemove={handleClearInput} uploading={uploading} progress={uploadProgress} error={fileError} onRetry={handleRetryUpload} />
      )}
    </Box>
  );
} 