import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import io from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]); // [{ id, username, avatar, status, first_name, last_name }]
  const [typingUsers, setTypingUsers] = useState([]); // [{ id, username, avatar }]
  const [projectPresence, setProjectPresence] = useState(new Map()); // projectId -> Map<userId, userInfo>
  const socketRef = useRef(null);

  // Function to establish Socket.IO connection
  const establishConnection = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      return;
    }

    // Disconnect existing connection if any
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    // Get socket URL from environment with fallbacks
    let socketUrl;
    
    // Try environment variables first
    if (import.meta.env.VITE_SOCKET_URL) {
      socketUrl = import.meta.env.VITE_SOCKET_URL;
    } else if (import.meta.env.VITE_API_BASE_URL) {
      socketUrl = import.meta.env.VITE_API_BASE_URL;
    } else {
      // Same-origin: in dev the Vite proxy forwards /socket.io (ws: true),
      // in Docker the nginx proxy does — no hardcoded backend port needed.
      socketUrl = window.location.origin;
    }

    // Create socket connection with authentication
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      forceNew: true,
      upgrade: true,
      rememberUpgrade: true,
      withCredentials: true
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });
    
    socket.on('disconnect', (reason) => {
      setConnected(false);
      setTypingUsers([]);
    });
    
    socket.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
      setConnected(false);
      
      if (err.message === 'Authentication error') {
        localStorage.removeItem('token');
      }
    });
    
    socket.on('reconnect_attempt', (attemptNumber) => {
      setConnected(false);
    });
    
    socket.on('reconnect', (attemptNumber) => {
      setConnected(true);
    });
    
    socket.on('reconnect_error', (err) => {
      console.error('[Socket] Reconnection error:', err.message);
    });
    
    socket.on('reconnect_failed', () => {
      console.error('[Socket] Reconnection failed after all attempts');
    });

    // Centralized presence management
    socket.on('presence:list', (data) => {
      // Handle new structured format: { projectId, users }
      if (data.projectId && Array.isArray(data.users)) {
        setProjectPresence(prev => {
          const newMap = new Map(prev);
          newMap.set(data.projectId, new Map(data.users.map(user => [user.id, user])));
          return newMap;
        });
        
        // Update global onlineUsers for backward compatibility
        const allUsers = Array.from(data.users);
        setOnlineUsers(allUsers);
      } else if (Array.isArray(data)) {
        // Handle legacy format: direct array
        setOnlineUsers(data);
      }
    });
    
    socket.on('presence:update', (data) => {
      // Handle new structured format: { projectId, user }
      if (data.projectId && data.user) {
        setProjectPresence(prev => {
          const newMap = new Map(prev);
          const projectUsers = newMap.get(data.projectId) || new Map();
          projectUsers.set(data.user.id, data.user);
          newMap.set(data.projectId, projectUsers);
          return newMap;
        });
        
        // Update global onlineUsers for backward compatibility
        setOnlineUsers(prev => {
          const idx = prev.findIndex(u => u.id === data.user.id);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = { ...updated[idx], ...data.user };
            return updated;
          } else {
            return [...prev, data.user];
          }
        });
      } else {
        // Handle legacy format: direct user object
        setOnlineUsers(prev => {
          const idx = prev.findIndex(u => u.id === data.id);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = { ...updated[idx], ...data };
            return updated;
          } else {
            return [...prev, data];
          }
        });
      }
    });
    
    socket.on('presence:remove', (data) => {
      // Handle new structured format: { projectId, userId }
      if (data.projectId && data.userId) {
        setProjectPresence(prev => {
          const newMap = new Map(prev);
          const projectUsers = newMap.get(data.projectId);
          if (projectUsers) {
            projectUsers.delete(data.userId);
            if (projectUsers.size === 0) {
              newMap.delete(data.projectId);
            }
          }
          return newMap;
        });
        
        // Update global onlineUsers for backward compatibility
        setOnlineUsers(prev => prev.filter(u => u.id !== data.userId));
      } else {
        // Handle legacy format: direct userId
        setOnlineUsers(prev => prev.filter(u => u.id !== data));
      }
    });

    // Typing events
    socket.on('typing:list', (users) => {
      setTypingUsers(users); // [{ id, username, avatar }]
    });
    
    socket.on('user:typing', (user) => {
      setTypingUsers(prev => {
        const idx = prev.findIndex(u => u.id === user.id);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], ...user };
          return updated;
        } else {
          return [...prev, user];
        }
      });
    });
    
    socket.on('user:stopped-typing', (userId) => {
      setTypingUsers(prev => prev.filter(u => u.id !== userId));
    });

    // Message events
    socket.on('message:new', (message) => {
      // Emit custom event for message handling
      window.dispatchEvent(new CustomEvent('chat:message:new', { detail: message }));
    });
    
    socket.on('message:edit', (message) => {
      window.dispatchEvent(new CustomEvent('chat:message:edit', { detail: message }));
    });
    
    socket.on('message:delete', (data) => {
      window.dispatchEvent(new CustomEvent('chat:message:delete', { detail: data }));
    });

    // Chat member events
    socket.on('chat:member:add', (data) => {
      window.dispatchEvent(new CustomEvent('chat:member:add', { detail: data }));
    });
    
    socket.on('chat:member:remove', (data) => {
      window.dispatchEvent(new CustomEvent('chat:member:remove', { detail: data }));
    });

    // Pin events
    socket.on('message:pin', (data) => {
      window.dispatchEvent(new CustomEvent('chat:message:pin', { detail: data }));
    });
    
    socket.on('message:unpin', (data) => {
      window.dispatchEvent(new CustomEvent('chat:message:unpin', { detail: data }));
    });
  };

  useEffect(() => {
    // Listen for user login event
    const handleUserLogin = () => {
      establishConnection();
    };

    // Listen for user logout event
    const handleUserLogout = () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setOnlineUsers([]);
      setTypingUsers([]);
    };

    // Listen for project membership changes (new project created, etc.)
    const handleProjectMembershipChange = () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setOnlineUsers([]);
      setTypingUsers([]);
      // Re-establish connection with updated memberships
      setTimeout(() => {
        establishConnection();
      }, 100);
    };

    // Check if user is already logged in on mount
    const token = localStorage.getItem('token');
    if (token) {
      establishConnection();
    }

    // Add event listeners
    window.addEventListener('userLogin', handleUserLogin);
    window.addEventListener('userLogout', handleUserLogout);
    window.addEventListener('projectMembershipChange', handleProjectMembershipChange);

    return () => {
      // Remove event listeners
      window.removeEventListener('userLogin', handleUserLogin);
      window.removeEventListener('userLogout', handleUserLogout);
      window.removeEventListener('projectMembershipChange', handleProjectMembershipChange);
      
      // Cleanup socket connection
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // Helper functions for emitting events
  const emitTyping = (projectId, username, userId, avatar) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('user:typing', { projectId, username, userId, avatar });
    }
  };

  const emitStoppedTyping = (projectId, userId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('user:stopped-typing', { projectId, userId });
    }
  };

  const emitMessage = (projectId, messageData) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('message:new', { projectId, ...messageData });
    }
  };

  const emitEditMessage = (projectId, messageData) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('message:edit', { projectId, ...messageData });
    }
  };

  const emitDeleteMessage = (projectId, messageId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('message:delete', { projectId, messageId });
    }
  };

  const emitPinMessage = (projectId, messageId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('message:pin', { projectId, messageId });
    }
  };

  const emitUnpinMessage = (projectId, messageId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('message:unpin', { projectId, messageId });
    }
  };

  const emitAddMember = (projectId, userId, accessLevel) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('chat:member:add', { projectId, userId, accessLevel });
    }
  };

  const emitRemoveMember = (projectId, userId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('chat:member:remove', { projectId, userId });
    }
  };

  const emitPresenceUpdate = (projectId, status) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('presence:update', { projectId, status });
    }
  };

  // Function to get online users for a specific project
  const getProjectOnlineUsers = useCallback((projectId) => {
    const projectUsers = projectPresence.get(projectId);
    return projectUsers ? Array.from(projectUsers.values()) : [];
  }, [projectPresence]);

  const value = {
    socket: socketRef.current,
    connected,
    onlineUsers,
    typingUsers,
    projectPresence,
    getProjectOnlineUsers,
    establishConnection,
    emitTyping,
    emitStoppedTyping,
    emitMessage,
    emitEditMessage,
    emitDeleteMessage,
    emitPinMessage,
    emitUnpinMessage,
    emitAddMember,
    emitRemoveMember,
    emitPresenceUpdate
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}; 