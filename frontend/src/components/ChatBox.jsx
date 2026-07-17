import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useSocket } from '../context/SocketContext';
import { useParams } from 'react-router-dom';
import SearchBar from './SearchBar';
import TypingIndicator from './TypingIndicator';
import ChatNotification from './ChatNotification';
import NotificationSettings from './NotificationSettings';
import MessageItem from './MessageItem';
import MessageErrorBoundary from './MessageErrorBoundary';
import FileUploadPreview from './FileUploadPreview';
import ChatHeader from './ChatHeader';
import ChatMessages from './ChatMessages';
import ChatInput from './ChatInput';
import { 
  CircularProgress, 
  Box, 
  TextField, 
  IconButton, 
  Button,
  Paper,
  Fade,
  Fab,
  Snackbar,
  Alert,
  Tooltip,
  Zoom,
  Backdrop,
  Badge,
  Typography,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import {
  Send as SendIcon,
  AttachFile as AttachFileIcon,
  KeyboardArrowDown as ArrowDownIcon,
  EmojiEmotions as EmojiIcon,
  KeyboardArrowUp as ArrowUpIcon,
  Clear as ClearIcon,
  CloudUpload as UploadIcon,
  Notifications as NotificationIcon,
  NotificationsOff as NotificationOffIcon,
  Settings as SettingsIcon,
  Reply as ReplyIcon
} from '@mui/icons-material';
import { useMembership } from '../context/MembershipContext';
import { VariableSizeList as List } from 'react-window';
import { validateFile, getFileIcon, formatFileSize } from '../utils/fileValidation';

const devLog = (...args) => {
  if (import.meta.env.DEV) console.log(...args);
};

// Helper function to extract mentions from text
function extractMentions(text) {
  const mentionRegex = /@(\w+)/g;
  const mentions = [];
  let match;
  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push(match[1]);
  }
  return mentions;
}

// Message sorting utility function
function sortMessagesByTime(messages) {
  return messages.sort((a, b) => {
    const dateA = new Date(a.created_at);
    const dateB = new Date(b.created_at);
    return dateA - dateB; // Ascending order (oldest first)
  });
}

// Load notification settings from localStorage
function loadNotificationSettings() {
  try {
    const saved = localStorage.getItem('chatNotificationSettings');
    return saved ? JSON.parse(saved) : {
      notificationsEnabled: true,
      soundEnabled: true,
      mentionNotifications: true,
      messageNotifications: true
    };
  } catch (err) {
    return {
      notificationsEnabled: true,
      soundEnabled: true,
      mentionNotifications: true,
      messageNotifications: true
    };
  }
}

export default function ChatBox({ 
  projectId: propProjectId, 
  project, 
  connected: propConnected, 
  showSidebar,
  setShowSidebar, 
  setShowPinnedMessages, 
  setShowAuditLog 
}) {
  const { projectId } = useParams();
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const actualProjectId = propProjectId || projectId;
  const { socket, connected: socketConnected, emitTyping, emitStoppedTyping, emitPresenceUpdate } = useSocket();
  const connected = propConnected !== undefined ? propConnected : socketConnected;
  const { getSectionAccessLevel, isProjectAdmin } = useMembership();
  const user = JSON.parse(localStorage.getItem('user'));
  
  // Only log once when component mounts, not on every render
  useEffect(() => {
    // Component mount logic
    if (fileInputRef.current) {
      const fileInputElement = fileInputRef.current;
      if (fileInputElement) {
        // File input is ready
      }
    }
    
    // Add test function to window for debugging
    window.testFileUpload = () => {
      // Test function for file upload debugging
    };
  }, [projectId, connected, user]);

  // State management
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(50);
  const [typingUsers, setTypingUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const [searchResults, setSearchResults] = useState([]);
  const [searchActive, setSearchActive] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [replyToMessage, setReplyToMessage] = useState(null);
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
  const [mentionSuggestions, setMentionSuggestions] = useState([]);
  const [mentionSearchTerm, setMentionSearchTerm] = useState('');
  const [projectUsers, setProjectUsers] = useState([]);
  const [notificationSettings, setNotificationSettings] = useState(loadNotificationSettings());
  const [showSuccessFeedback, setShowSuccessFeedback] = useState(false);
  const [chatAccess, setChatAccess] = useState(null);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isWindowFocused, setIsWindowFocused] = useState(true);
  const [mentionCount, setMentionCount] = useState(0);

  // Refs
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const listRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const [notification, setNotification] = useState({ open: false, message: '', type: 'info', action: null });

  const MAX_INPUT_ROWS = 4;

  // Fetch chat access level
  const fetchChatAccess = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/access`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (res.ok) {
        const data = await res.json();
        setChatAccess(data);
      }
    } catch (error) {
      console.error('[ChatBox] Error fetching chat access:', error);
    }
  };

  // Focus management
  useEffect(() => {
    const handleFocus = () => {
      setIsWindowFocused(true);
      setUnreadCount(0);
      setMentionCount(0);
      if (connected && projectId && user) {
        emitPresenceUpdate(projectId, 'online');
      }
    };

    const handleBlur = () => {
      setIsWindowFocused(false);
      if (connected && projectId && user) {
        emitStoppedTyping(projectId, user.id);
        emitPresenceUpdate(projectId, 'away');
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [connected, projectId, user, emitPresenceUpdate, emitStoppedTyping]);

  // Load more messages
  const handleLoadMore = async () => {
    if (loading || !hasMore) return;
    
    try {
      setLoadingMore(true);
      const res = await fetch(`/api/projects/${projectId}/chat/messages?limit=${limit}&offset=${offset}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (res.ok) {
        const data = await res.json();
        const newMessages = data.messages || [];
        
        if (newMessages.length < limit) {
          setHasMore(false);
        }
        
        setMessages(prev => [...newMessages, ...prev]);
        setOffset(prev => prev + newMessages.length);
      }
    } catch (error) {
      console.error('[ChatBox] Error loading more messages:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      if (!projectId) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const res = await fetch(`/api/projects/${projectId}/chat/messages?limit=${limit}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (res.ok) {
          const data = await res.json();
          const sortedMessages = sortMessagesByTime(data.messages || []);
          setMessages(sortedMessages);
          setHasMore(sortedMessages.length === limit);
          setOffset(sortedMessages.length);
        } else {
          setError('Failed to load messages');
        }
      } catch (error) {
        console.error('[ChatBox] Error loading messages:', error);
        setError('Failed to load messages');
      } finally {
        setLoading(false);
      }
    };

    loadMessages();
    fetchChatAccess();
  }, [projectId]);

  // Socket event handlers
  useEffect(() => {
    if (!socket || !connected) return;

    const handleNewMessage = (msg) => {
      devLog('[ChatBox] Received new message:', msg);
      devLog('[ChatBox] Current projectId:', projectId);
      devLog('[ChatBox] Message projectId:', msg.projectId);
      devLog('[ChatBox] Project match:', msg.projectId === projectId);
      
      // Only add message if it's for this project
      if (msg.projectId === projectId) {
        devLog('[ChatBox] Processing message for current project');
        setMessages(prev => {
          // Check if message already exists
          const exists = prev.some(m => m.id === msg.id);
          devLog('[ChatBox] Message already exists:', exists);
          if (exists) {
            return prev;
          }
          
          const newMessage = {
            ...msg,
            created_at: msg.created_at || new Date().toISOString()
          };
          
          devLog('[ChatBox] Adding new message to state');
          const updatedMessages = [...prev, newMessage];
          return sortMessagesByTime(updatedMessages);
        });
        
        // Show notification if enabled and message is from another user
        if (notificationSettings.messageNotifications && msg.user_id !== user?.id) {
          const senderName = msg.user?.first_name && msg.user?.last_name 
            ? `${msg.user.first_name} ${msg.user.last_name}` 
            : msg.user?.username || 'Unknown user';
          
          setNotification({
            open: true,
            message: `${isFa ? 'پیام جدید از' : 'New message from'} ${senderName}`,
            type: 'info',
            action: null
          });
        }
      }
    };

    const handleEditEvent = (msg) => {
      if (msg.projectId === projectId) {
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, content: msg.content, edited_at: msg.edited_at } : m));
      }
    };

    const handleDeleteEvent = (data) => {
      if (data.projectId === projectId) {
        const deletedId = data.messageId || data.id;
        // Keep the message visible as a "deleted" placeholder
        setMessages(prev => prev.map(m => m.id === deletedId
          ? { ...m, deleted_at: data.deleted_at || new Date().toISOString(), content: null, file_url: null }
          : m
        ));
      }
    };

    const handleReactionEvent = (data) => {
      if (data.projectId === projectId) {
        setMessages(prev => prev.map(m => {
          if (m.id === data.messageId) {
            return {
              ...m,
              reactions: data.reactions
            };
          }
          return m;
        }));
      }
    };

    const handleTypingList = (users) => {
      setTypingUsers(users.filter(u => u.id !== user?.id));
    };

    const handlePresenceList = (data) => {
      if (data.projectId === projectId) {
        setOnlineUsers(data.users || []);
      }
    };

    const handlePresenceUpdate = (data) => {
      if (data.projectId === projectId) {
        setOnlineUsers(prev => {
          const updated = prev.filter(u => u.id !== data.user.id);
          return [...updated, data.user];
        });
      }
    };

    const handlePresenceRemove = (data) => {
      if (data.projectId === projectId) {
        setOnlineUsers(prev => prev.filter(u => u.id !== data.userId));
      }
    };

    // Register event listeners
    devLog('[ChatBox] Registering socket event listeners');
    devLog('[ChatBox] Socket connected:', connected);
    devLog('[ChatBox] Socket instance:', !!socket);
    
    socket.on('message:new', handleNewMessage);
    socket.on('message:edit', handleEditEvent);
    socket.on('message:delete', handleDeleteEvent);
    socket.on('typing:list', handleTypingList);
    socket.on('presence:list', handlePresenceList);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('presence:remove', handlePresenceRemove);
    
    devLog('[ChatBox] Socket event listeners registered');

    // Cleanup
    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('message:edit', handleEditEvent);
      socket.off('message:delete', handleDeleteEvent);
      socket.off('typing:list', handleTypingList);
      socket.off('presence:list', handlePresenceList);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('presence:remove', handlePresenceRemove);
    };
  }, [socket, connected, projectId, user, notificationSettings]);

  // Input change handler with typing indicator
  const handleInputChange = (e) => {
    const value = e.target.value;
    setInput(value);
    
    // Handle mention suggestions
    const lastWord = value.split(' ').pop();
    if (lastWord && lastWord.startsWith('@') && lastWord.length > 1) {
      const searchTerm = lastWord.substring(1);
      setMentionSearchTerm(searchTerm);
      
      // Filter project users for mentions
      const suggestions = projectUsers.filter(user => 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.first_name && user.first_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.last_name && user.last_name.toLowerCase().includes(searchTerm.toLowerCase()))
      ).slice(0, 5);
      
      setMentionSuggestions(suggestions);
      setShowMentionSuggestions(suggestions.length > 0);
    } else {
      setShowMentionSuggestions(false);
      setMentionSuggestions([]);
    }
    
    // Typing indicator
    if (connected && projectId && user) {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      emitTyping(projectId, user.username, user.id, user.avatar);
      
      typingTimeoutRef.current = setTimeout(() => {
        emitStoppedTyping(projectId, user.id);
        typingTimeoutRef.current = null;
      }, 2000);
    }
  };

  // Keyboard event handler
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (e.ctrlKey) {
        e.preventDefault();
        handleSend(e);
      } else if (e.shiftKey) {
        // Allow new line
        return;
      } else {
        e.preventDefault();
        handleSend(e);
      }
    }
  };

  // Clear input handler
  const handleClearInput = () => {
    setInput('');
    setFile(null);
    setFileError('');
    setUploadProgress(0);
    setReplyToMessage(null);
    
    // Clear file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Drag and drop handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(prev => prev + 1);
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
    setDragActive(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(prev => prev - 1);
    if (dragCounter === 0) {
    setDragActive(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setDragCounter(0);
    
    // Check if user has read-only access
    const isReadOnly = chatAccess?.accessLevel === 'read_only' || !chatAccess?.canSendMessages;
    if (isReadOnly) {
      return;
    }
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      handleFileChange({ target: { files: [droppedFile] } });
    }
  };

  // Handle file input with enhanced validation and logging
  const handleFileChange = (e) => {
    
    // Check if user has read-only access
    const isReadOnly = chatAccess?.accessLevel === 'read_only' || !chatAccess?.canSendMessages;
    
    if (isReadOnly) {
      setNotification({
        open: true,
        message: isFa ? 'شما دسترسی آپلود فایل ندارید' : 'You do not have file upload permission',
        type: 'error',
        action: null
      });
      return;
    }
    
    const selectedFile = e.target.files[0];
    
    if (!selectedFile) {
      return;
    }
    
    // Use centralized validation
    const validationResult = validateFile(selectedFile);
    
    if (!validationResult.success) {
      setFileError(validationResult.error);
      setFile(null);
      setNotification({
        open: true,
        message: validationResult.error,
        type: 'error',
        action: null
      });
      return;
    }
    
    setFileError('');
    setFile(selectedFile);
    
    // Show success notification for valid file
    setNotification({
      open: true,
      message: isFa ? `فایل "${selectedFile.name}" با موفقیت انتخاب شد.` : `File "${selectedFile.name}" selected.`,
      type: 'success',
      action: null
    });
  };

  // Retry file upload with logging
  const handleRetryUpload = () => {
    if (file) {
      setFileError('');
      setUploadProgress(0);
    }
  };

  // Send message with enhanced file handling and comprehensive logging
  const handleSend = async (e) => {
    e.preventDefault();
    
    // Check if user can send messages
    const cannotSendMessages = !chatAccess?.canSendMessages;
    
    if (cannotSendMessages) {
      setNotification({
        open: true,
        message: isFa ? 'شما دسترسی ارسال پیام ندارید' : 'You do not have permission to send messages',
        type: 'error',
        action: null
      });
      return;
    }
    
    if ((!input.trim() && !file) || sending) {
      return;
    }
    
    setSending(true);
    if (file) {
      setUploading(true);
    }
    setUploadProgress(0);
    
    try {
      let data, res;
      if (file) {
        
        const formData = new FormData();
        formData.append('file', file);
        if (input.trim()) formData.append('content', input);
        formData.append('type', file.type.startsWith('image/') ? 'image' : 'file');
        
        res = await fetch(`/api/projects/${projectId}/chat/messages`, {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${localStorage.getItem('token')}` 
          },
          body: formData,
        });
        
        // Simulate progress with realistic timing
        const totalSteps = 20;
        for (let i = 0; i <= totalSteps; i++) {
          setUploadProgress((i / totalSteps) * 100);
          await new Promise(r => setTimeout(r, 50 + Math.random() * 100));
        }
      } else {
        const messageData = { content: input };
        
        // Add reply_to field if replying to a message
        if (replyToMessage) {
          messageData.reply_to = replyToMessage.id;
        }
        
        res = await fetch(`/api/projects/${projectId}/chat/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(messageData)
        });
      }
      
      data = await res.json();
      
      devLog('[ChatBox] Message send response:', data);
      devLog('[ChatBox] Response status:', res.ok);
      devLog('[ChatBox] Response data:', data);
      
      if (res.ok && data.message) {
        devLog('[ChatBox] Message sent successfully');
        devLog('[ChatBox] Message data:', data.message);
        
        // Stop typing when message is sent
        if (socket && socket.connected && user?.id) {
          devLog('[ChatBox] Stopping typing indicator');
          emitStoppedTyping(projectId, user.id);
        }
        
        // Clear typing timeout
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = null;
        }
        
        // Clear input immediately for better UX
        setInput('');
        setFile(null);
        setUploadProgress(0);
        setReplyToMessage(null); // Clear reply context
        
        // Show success feedback
        setShowSuccessFeedback(true);
        setTimeout(() => setShowSuccessFeedback(false), 2000);
        
        // Update presence status to online after sending
        if (connected && projectId) {
          emitPresenceUpdate(projectId, 'online');
        }
        
        // Add message to local state immediately for better UX
        // Socket.IO will handle consistency and prevent duplicates
        const newMessage = {
          ...data.message,
          user: user, // Add user info for display
          created_at: data.message.created_at || new Date().toISOString()
        };
        
        setMessages(prev => {
          // Check if message already exists (from Socket.IO)
          const exists = prev.some(m => m.id === newMessage.id);
          if (exists) {
            return prev;
          }
          
          const updatedMessages = [...prev, newMessage];
          return sortMessagesByTime(updatedMessages);
        });
        
        // Don't emit socket event here - backend handles it
        // The backend will emit the message to all connected clients
      } else {
        console.error('[ChatBox] Send failed:', {
          status: res.status,
          data: data,
          error: data.message
        });
        setError(data.message || (isFa ? 'خطا در ارسال پیام' : 'Failed to send message'));
        if (file) {
          setFileError(data.message || (isFa ? 'خطا در آپلود فایل' : 'File upload failed'));
        }
        
        setNotification({
          open: true,
          message: data.message || (isFa ? 'خطا در ارسال پیام' : 'Failed to send message'),
          type: 'error',
          action: null
        });
      }
    } catch (err) {
      console.error('[ChatBox] Error sending message:', err);
      console.error('[ChatBox] Error details:', {
        message: err.message,
        stack: err.stack,
        name: err.name
      });
      setError(isFa ? 'خطا در ارسال پیام' : 'Failed to send message');
      if (file) {
        setFileError(isFa ? 'خطا در آپلود فایل' : 'File upload failed');
      }
      
      setNotification({
        open: true,
        message: isFa ? 'خطا در ارتباط با سرور' : 'Server connection error',
        type: 'error',
        action: null
      });
    } finally {
      setSending(false);
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // Handle search results
  const handleSearchResults = useCallback((results) => {
    // Only activate search if results are non-empty
    if (Array.isArray(results) && results.length > 0) {
      setSearchResults(results);
      setSearchActive(true);
    } else {
      // If no results, do not activate search mode
      setSearchResults([]);
      setSearchActive(false);
    }
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchResults([]);
    setSearchActive(false);
  }, []);

  // Edit message logic
  const handleEdit = (msg) => {
    setEditingId(msg.id);
    setEditValue(msg.content || '');
  };

  const handleEditSave = async (msg) => {
    if (!editValue.trim()) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/messages/${msg.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ content: editValue })
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setMessages(prev => prev.map(m => 
          m.id === msg.id ? { ...m, content: data.message.content, edited_at: data.message.edited_at } : m
        ));
        setEditingId(null);
        setEditValue('');
        if (socket && socket.connected) {
          socket.emit('message:edit', {
            ...data.message,
            chatId: projectId,
            projectId: projectId
          });
        }
      } else {
        setError(data.message || (isFa ? 'خطا در ویرایش پیام' : 'Failed to edit message'));
      }
    } catch (err) {
      setError(isFa ? 'خطا در ویرایش پیام' : 'Failed to edit message');
    }
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  // State for delete confirmation dialog
  const [deleteConfirmMsg, setDeleteConfirmMsg] = useState(null);

  // Delete message logic — uses confirm dialog instead of window.confirm
  const handleDelete = async (msg) => {
    setDeleteConfirmMsg(msg);
  };

  const handleConfirmDelete = async () => {
    const msg = deleteConfirmMsg;
    setDeleteConfirmMsg(null);
    if (!msg) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/messages/${msg.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (res.ok) {
        // Mark as deleted locally; the backend broadcasts message:delete to
        // everyone (including us), so no client-side emit is needed
        setMessages(prev => prev.map(m => m.id === msg.id
          ? { ...m, deleted_at: new Date().toISOString(), content: null, file_url: null }
          : m
        ));
      } else {
        setError(data.message || (isFa ? 'خطا در حذف پیام' : 'Failed to delete message'));
      }
    } catch (err) {
      setError(isFa ? 'خطا در حذف پیام' : 'Failed to delete message');
    }
  };

  // Pin/unpin logic
  const handlePin = async (msg) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/pins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ message_id: msg.id })
      });
      const data = await res.json();
      if (res.ok && data.pin) {
        setNotification({ open: true, message: isFa ? 'پیام پین شد.' : 'Message pinned.', type: 'info', action: null });
        if (socket && socket.connected) {
          // projectId is required — the server relays to the project room
          socket.emit('message:pin', { ...msg, projectId, messageId: msg.id });
        }
      } else {
        setError(data.message || (isFa ? 'خطا در پین کردن پیام' : 'Failed to pin message'));
      }
    } catch (err) {
      setError(isFa ? 'خطا در پین کردن پیام' : 'Failed to pin message');
    }
  };

  // Handle message reactions
  const handleReaction = async (messageId, emoji) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/chat/messages/${messageId}/reactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ emoji })
      });
      
      if (res.ok) {
        // Update local message reactions
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, reactions: { ...msg.reactions, [emoji]: [...(msg.reactions?.[emoji] || []), user.id] } }
            : msg
        ));
        
        // Emit reaction event to other users
        if (socket && socket.connected) {
          socket.emit('message:react', { messageId, emoji, userId: user.id });
        }
      }
    } catch (err) {
      console.error('Failed to add reaction:', err);
    }
  };

  const handleReply = (msg) => {
    // Set reply context
    setReplyToMessage(msg);
    setInput(`@${msg.user?.username} `);
    
    // Focus on input
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        // Move cursor to end
        const length = inputRef.current.value.length;
        inputRef.current.setSelectionRange(length, length);
      }
    }, 100);
  };

  // Handle notification settings change
  const handleNotificationSettingsChange = (newSettings) => {
    setNotificationSettings(newSettings);
  };

  // Render message item for virtualization
  const renderMessageItem = useCallback(({ index, style }) => {
    const msg = (searchActive ? searchResults : messages)[index];
    if (!msg) return null;

  return (
      <div style={style}>
        <MessageErrorBoundary>
          <MessageItem
            message={msg}
            currentUser={user}
            isProjectAdmin={isProjectAdmin(projectId)}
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
            chatAccess={chatAccess}
          />
        </MessageErrorBoundary>
      </div>
    );
  }, [searchActive, searchResults, messages, user?.id, projectId, isProjectAdmin, editingId, editValue, chatAccess]);

  const currentMessages = searchActive ? searchResults : messages;
  const shouldUseVirtualization = currentMessages.length > 0; // Changed threshold to 0

  // Debug function to test file upload
  const testFileUpload = () => {
    
    // Create a test file
    const testContent = 'This is a test file for debugging';
    const testBlob = new Blob([testContent], { type: 'text/plain' });
    const testFile = new File([testBlob], 'test.txt', { type: 'text/plain' });
    
    // Simulate file selection
    const testEvent = {
      target: {
        files: [testFile]
      }
    };
    
    handleFileChange(testEvent);
  };

  // Add test button to window for debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.testFileUpload = testFileUpload;
    }
  }, [file, chatAccess, connected, sending]);

  return (
    <>
    <Paper
      elevation={3}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: 'background.paper',
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        '&:hover': {
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
          transition: 'box-shadow 0.3s ease-in-out',
        },
        // Ensure input is always visible
        minHeight: '400px',
      }}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Enhanced Drag Overlay, Notifications, Modals, etc. */}
      <Backdrop open={dragActive} sx={{ zIndex: 1000, backgroundColor: 'rgba(25, 118, 210, 0.15)', backdropFilter: 'blur(4px)' }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            p: 4,
            borderRadius: 4,
            backgroundColor: 'background.paper',
            boxShadow: 8,
            border: 3,
            borderColor: 'primary.main',
            borderStyle: 'dashed',
            animation: 'pulse 2s infinite',
            '@keyframes pulse': {
              '0%': { transform: 'scale(1)', opacity: 1 },
              '50%': { transform: 'scale(1.05)', opacity: 0.8 },
              '100%': { transform: 'scale(1)', opacity: 1 },
            },
          }}
        >
          <UploadIcon sx={{ fontSize: 72, color: 'primary.main', mb: 3 }} />
          <Typography variant="h4" color="primary.main" sx={{ mb: 2, fontWeight: 600 }}>
            {isFa ? 'فایل را رها کنید' : 'Drop the file'}
          </Typography>
          <Typography variant="body1" color="text.secondary" textAlign="center" sx={{ maxWidth: 300 }}>
            {isFa ? 'فایل خود را در اینجا رها کنید تا به چت اضافه شود' : 'Drop your file here to add it to the chat'}
          </Typography>
        </Box>
      </Backdrop>
      <ChatNotification {...notification} onClose={() => setNotification(n => ({ ...n, open: false }))} playSound={notificationSettings.soundEnabled} isMention={notification.type === 'mention'} />
      <NotificationSettings open={showNotificationSettings} onClose={() => setShowNotificationSettings(false)} onSettingsChange={handleNotificationSettingsChange} settings={notificationSettings} />
      <Snackbar open={showSuccessFeedback} autoHideDuration={2000} onClose={() => setShowSuccessFeedback(false)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert onClose={() => setShowSuccessFeedback(false)} severity="success" sx={{ width: '100%', borderRadius: 2, boxShadow: 3 }}>
          {isFa ? 'پیام با موفقیت ارسال شد!' : 'Message sent!'}
        </Alert>
      </Snackbar>
      {/* Header */}
      <ChatHeader
        isWindowFocused={isWindowFocused}
        mentionCount={mentionCount}
        notificationSettings={notificationSettings}
        setShowNotificationSettings={setShowNotificationSettings}
        handleSearchResults={<SearchBar onResults={handleSearchResults} />}
        searchActive={searchActive}
        handleClearSearch={handleClearSearch}
        projectName={project?.name || (isFa ? 'پروژه' : 'Project')}
        connected={connected}
        showSidebar={showSidebar}
        onShowMembers={() => setShowSidebar && setShowSidebar(!showSidebar)}
        onShowPinnedMessages={() => setShowPinnedMessages && setShowPinnedMessages(true)}
        onShowAuditLog={() => setShowAuditLog && setShowAuditLog(true)}
      />
      {/* Messages */}
      <ChatMessages
        loading={loading}
        error={error}
        currentMessages={currentMessages}
        hasMore={hasMore}
        handleLoadMore={handleLoadMore}
        loadingMore={false} // No separate loadingMore state, handled by infinite scroll
        atBottom={true} // Always at bottom for now
        showScrollButton={showScrollButton}
        unreadCount={0} // No unread count in this component
        searchActive={searchActive}
        scrollToBottom={() => {}} // No direct scrollToBottom here, handled by List
        handleScroll={() => {}} // No direct handleScroll here, handled by List
        MessageItem={MessageItem}
        user={user}
        isProjectAdmin={isProjectAdmin(projectId)}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
        handlePin={handlePin}
        handleReply={handleReply}
        handleReaction={handleReaction}
        editingId={editingId}
        editValue={editValue}
        setEditValue={setEditValue}
        handleEditSave={handleEditSave}
        handleEditCancel={handleEditCancel}
      />
      {/* Input */}
                  <ChatInput
              replyToMessage={replyToMessage}
              setReplyToMessage={setReplyToMessage}
              input={input}
              setInput={setInput}
              handleInputChange={handleInputChange}
              handleKeyDown={handleKeyDown}
              isInputFocused={isInputFocused}
              setIsInputFocused={setIsInputFocused}
              connected={connected}
              sending={sending}
              isSuperAdmin={user?.username === 'su-admin'}
              inputRef={inputRef}
              MAX_INPUT_ROWS={MAX_INPUT_ROWS}
              handleSend={handleSend}
              fileInputRef={fileInputRef}
              handleFileChange={handleFileChange}
              file={file}
              handleClearInput={handleClearInput}
              fileError={fileError}
              uploading={uploading}
              uploadProgress={uploadProgress}
              handleRetryUpload={handleRetryUpload}
              showMentionSuggestions={showMentionSuggestions}
              mentionSuggestions={mentionSuggestions}
              mentionSearchTerm={mentionSearchTerm}
              setShowMentionSuggestions={setShowMentionSuggestions}
              setMentionSuggestions={setMentionSuggestions}
              projectUsers={projectUsers}
              user={user}
              TypingIndicator={TypingIndicator}
              emitStoppedTyping={emitStoppedTyping}
              emitPresenceUpdate={emitPresenceUpdate}
              projectId={projectId}
              chatAccess={chatAccess}
            />
    </Paper>

    {/* Delete message confirmation dialog */}
    <Dialog open={Boolean(deleteConfirmMsg)} onClose={() => setDeleteConfirmMsg(null)} maxWidth="xs" fullWidth>
      <DialogTitle>{isFa ? 'حذف پیام' : 'Delete message'}</DialogTitle>
      <DialogContent>
        <DialogContentText>{isFa ? 'آیا از حذف این پیام مطمئن هستید؟ این عملیات قابل بازگشت نیست.' : 'Delete this message? This cannot be undone.'}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setDeleteConfirmMsg(null)}>{isFa ? 'لغو' : 'Cancel'}</Button>
        <Button onClick={handleConfirmDelete} color="error" variant="contained">{isFa ? 'حذف' : 'Delete'}</Button>
      </DialogActions>
    </Dialog>
    </>
  );
}
