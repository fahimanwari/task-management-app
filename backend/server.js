const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('./src/utils/superAdmin');
const http = require('http');
const app = require('./src/app');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const pool = require('./src/config/pool');

// Use fixed port
const PORT = process.env.PORT || 3002;

const server = http.createServer(app);

// BUGFIX: Use same CORS allowlist as Express — do NOT open Socket.IO to all origins
const socketAllowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:8080',
  process.env.FRONTEND_URL,
  process.env.FRONTEND_URL?.replace('http://', 'https://'),
  process.env.FRONTEND_URL?.replace('https://', 'http://')
].filter(Boolean);

const socketLocalNetworkPatterns = [
  /^http:\/\/192\.168\.\d+\.\d+:\d+$/,
  /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/,
  /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  /^http:\/\/localhost:\d+$/
];

const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      // Docker deployment: traffic reaches here through the nginx proxy
      // (same-origin) and the backend port is not published — safe to relax.
      if (process.env.CORS_ALLOW_ALL === 'true') return callback(null, true);
      if (!origin) return callback(null, true);
      if (socketAllowedOrigins.includes(origin)) return callback(null, true);
      for (const pattern of socketLocalNetworkPatterns) {
        if (pattern.test(origin)) return callback(null, true);
      }
      callback(new Error('Not allowed by Socket.IO CORS'));
    },
    methods: ["GET", "POST"],
    credentials: true
  },
  allowEIO3: true,
  transports: ['websocket', 'polling']
});

// Make Socket.IO instance globally available for controllers
global.io = io;

// JWT authentication middleware for Socket.IO
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Global state for tracking users and their presence
const connectedUsers = new Map(); // userId -> { socketId, username, avatar, status, projectIds }
const typingUsersByProject = new Map(); // projectId -> Map<userId, userInfo>
const presenceByProject = new Map(); // projectId -> Map<userId, presenceInfo>

// Helper function to update presence for a project
function updatePresenceForProject(projectId, userId, presenceInfo) {
  if (!presenceByProject.has(projectId)) {
    presenceByProject.set(projectId, new Map());
  }
  presenceByProject.get(projectId).set(userId, presenceInfo);
  
  // Broadcast presence update to all users in the project
  io.to(`project_${projectId}`).emit('presence:update', {
    projectId: projectId,
    user: {
      id: userId,
      ...presenceInfo
    }
  });
}

// Helper function to remove presence for a project
function removePresenceForProject(projectId, userId) {
  if (presenceByProject.has(projectId)) {
    presenceByProject.get(projectId).delete(userId);
    
    // Broadcast presence removal to all users in the project
    io.to(`project_${projectId}`).emit('presence:remove', {
      projectId: projectId,
      userId: userId
    });
  }
}

// Helper function to get presence list for a project
function getPresenceListForProject(projectId) {
  if (!presenceByProject.has(projectId)) {
    return [];
  }
  return Array.from(presenceByProject.get(projectId).values());
}

// Helper function to broadcast presence list to a specific user for a project
function sendPresenceListToUser(socket, projectId) {
  const presenceList = getPresenceListForProject(projectId);
  socket.emit('presence:list', {
    projectId: projectId,
    users: presenceList
  });
}

io.on('connection', async (socket) => {
  try {
    const userId = socket.user.id;
    const isSuperAdmin = isSuperAdminUser(socket.user);

    // Personal room for targeted events (in-app notifications)
    socket.join(`user_${userId}`);

    try {
      let res;
      if (isSuperAdmin) {
        res = await pool.query(
          `SELECT DISTINCT pc.project_id, pc.id as chat_id FROM project_chats pc`
        );
      } else {
        res = await pool.query(
          `SELECT DISTINCT pc.project_id, pc.id as chat_id 
           FROM project_chats pc
           WHERE EXISTS (
             SELECT 1 FROM project_chat_members pcm 
             WHERE pcm.chat_id = pc.id AND pcm.user_id = $1 AND pcm.is_active = true
           ) OR EXISTS (
             SELECT 1 FROM project_memberships pm 
             WHERE pm.project_id = pc.project_id AND pm.user_id = $1 AND pm.role = 'project_admin'
           ) OR EXISTS (
             SELECT 1 FROM section_memberships sm
             JOIN sections s ON sm.section_id = s.id
             WHERE s.project_id = pc.project_id AND sm.user_id = $1
           )`,
          [userId]
        );
      }
      
      const userChatIds = res.rows.map(row => row.chat_id);
      const userProjectIds = res.rows.map(row => row.project_id);
      
      // Join rooms for each project
      let roomsJoined = 0;
      
      for (const row of res.rows) {
        const projectRoom = `project_${row.project_id}`;
        
        try {
          socket.join(projectRoom);
          roomsJoined++;
        } catch (joinError) {
          console.error(`[Socket.IO] Error joining room ${projectRoom} for user ${socket.user.username}:`, joinError);
        }
      }
      
      // If no rooms were joined but user should have access, try a fallback
      if (roomsJoined === 0 && userProjectIds.length > 0) {
        for (const projectId of userProjectIds) {
          const projectRoom = `project_${projectId}`;
          try {
            socket.join(projectRoom);
            roomsJoined++;
          } catch (joinError) {
            console.error(`[Socket.IO] Fallback error joining room ${projectRoom}:`, joinError);
          }
        }
      }
      
      // Track user presence for each project
      const userPresenceInfo = {
        id: userId,
        username: socket.user.username,
        avatar: socket.user.avatar,
        status: 'online',
        first_name: socket.user.first_name,
        last_name: socket.user.last_name
      };
      
      // Add user to presence tracking for each project
      for (const projectId of userProjectIds) {
        updatePresenceForProject(projectId, userId, userPresenceInfo);
      }
      
      // Store user connection info
      connectedUsers.set(userId, {
        socketId: socket.id,
        username: socket.user.username,
        avatar: socket.user.avatar,
        status: 'online',
        projectIds: userProjectIds
      });
      
      // Send current presence list to the newly connected user
      for (const projectId of userProjectIds) {
        sendPresenceListToUser(socket, projectId);
      }
      
      // --- Event Handlers ---
      socket.on('message:new', async (data) => {
        try {
          const isSuperAdminLocal = isSuperAdminUser(socket.user);
          let hasAccess = false;

          if (isSuperAdminLocal) {
            hasAccess = true;
          } else {
            // The chat must belong to the project being broadcast to —
            // otherwise access to chat A could be used to post into room B.
            const accessResult = await pool.query(
              `SELECT 1 FROM project_chats pc
               WHERE pc.id = $1 AND pc.project_id = $3 AND (
                 EXISTS (
                   SELECT 1 FROM project_chat_members pcm
                   WHERE pcm.chat_id = pc.id AND pcm.user_id = $2 AND pcm.is_active = true
                 ) OR EXISTS (
                   SELECT 1 FROM project_memberships pm
                   WHERE pm.project_id = pc.project_id AND pm.user_id = $2 AND pm.role = 'project_admin'
                 ) OR EXISTS (
                   SELECT 1 FROM section_memberships sm
                   JOIN sections s ON sm.section_id = s.id
                   WHERE s.project_id = pc.project_id AND sm.user_id = $2
                 )
               )`,
              [data.chatId, socket.user.id, data.projectId]
            );
            hasAccess = accessResult.rows.length > 0;
          }

          if (!hasAccess) return;
        } catch (validationError) {
          console.error('[Socket.IO] Error validating message access:', validationError);
          return;
        }

        // Broadcast to all users in the project (including sender for consistency)
        const roomName = `project_${data.projectId}`;
        io.to(roomName).emit('message:new', data);
      });
      
      // Relay guard: the sender must have access to the target project.
      // Membership is resolved at connection time; users added to a project
      // mid-session reconnect to pick up the new room anyway.
      const canRelayToProject = (projectId) =>
        !!projectId && (isSuperAdmin || userProjectIds.includes(projectId));

      // Guard for edit/delete relays: the referenced message must exist in the
      // target project and the sender must be its author (or, when ownerOnly
      // is false, a project admin). Mirrors the REST rules — the relay itself
      // must not be forgeable.
      async function canRelayMessageMutation(projectId, messageId, { ownerOnly = false } = {}) {
        if (!canRelayToProject(projectId)) return false;
        if (isSuperAdmin && !ownerOnly) return true;
        if (!messageId) return false;
        try {
          const result = await pool.query(
            `SELECT 1
             FROM project_chat_messages pcm
             JOIN project_chats pc ON pcm.chat_id = pc.id
             WHERE pcm.id = $1 AND pc.project_id = $2
               AND (pcm.user_id = $3 OR ($4 = false AND EXISTS (
                 SELECT 1 FROM project_memberships pm
                 WHERE pm.project_id = pc.project_id
                   AND pm.user_id = $3 AND pm.role = 'project_admin'
               )))`,
            [messageId, projectId, userId, ownerOnly]
          );
          return result.rows.length > 0;
        } catch (err) {
          console.error('[Socket.IO] Error validating message mutation relay:', err);
          return false;
        }
      }

      socket.on('message:edit', async (data) => {
        if (!(await canRelayMessageMutation(data.projectId, data.messageId || data.id))) return;
        io.to(`project_${data.projectId}`).emit('message:edit', data);
      });

      // Deletion is owner-only (matches the REST rule): even admins cannot
      // broadcast a delete for someone else's message.
      socket.on('message:delete', async (data) => {
        if (!(await canRelayMessageMutation(data.projectId, data.messageId || data.id, { ownerOnly: true }))) return;
        io.to(`project_${data.projectId}`).emit('message:delete', data);
      });

      // Helper to update typing state and broadcast
      function broadcastTypingList(projectId) {
        const users = Array.from((typingUsersByProject.get(projectId) || new Map()).values());
        io.to(`project_${projectId}`).emit('typing:list', users);
      }

      // Identity comes from the authenticated socket, never from the payload,
      // so one user cannot impersonate another in typing indicators.
      socket.on('user:typing', (data) => {
        const { projectId } = data;
        if (!canRelayToProject(projectId)) return;
        if (!typingUsersByProject.has(projectId)) {
          typingUsersByProject.set(projectId, new Map());
        }
        typingUsersByProject.get(projectId).set(userId, {
          id: userId,
          username: socket.user.username,
          avatar: socket.user.avatar
        });
        broadcastTypingList(projectId);
      });

      socket.on('user:stopped-typing', (data) => {
        const { projectId } = data;
        if (typingUsersByProject.has(projectId)) {
          typingUsersByProject.get(projectId).delete(userId);
          broadcastTypingList(projectId);
        }
      });

      socket.on('user:online', (data) => {
        if (!canRelayToProject(data.projectId)) return;
        io.to(`project_${data.projectId}`).emit('user:online', { userId });
      });

      socket.on('user:offline', (data) => {
        if (!canRelayToProject(data.projectId)) return;
        io.to(`project_${data.projectId}`).emit('user:offline', { userId });
      });
      
      // Handle presence status updates
      socket.on('presence:update', (data) => {
        const { projectId, status } = data;
        if (userProjectIds.includes(projectId)) {
          const updatedPresenceInfo = {
            ...userPresenceInfo,
            status: status || 'online'
          };
          updatePresenceForProject(projectId, userId, updatedPresenceInfo);
        }
      });
      
      // Chat member management events
      socket.on('chat:member:add', async (data) => {
        const { projectId, userId: addUserId, accessLevel } = data;

        if (!isSuperAdmin && !userProjectIds.includes(projectId)) {
          return;
        }

        try {
          const userResult = await pool.query(
            'SELECT id, username, email, avatar, first_name, last_name FROM users WHERE id = $1',
            [addUserId]
          );

          if (userResult.rows.length > 0) {
            const member = userResult.rows[0];
            io.to(`project_${projectId}`).emit('chat:member:add', {
              projectId,
              userId: addUserId,
              accessLevel,
              member
            });
          }
        } catch (err) {
          console.error('[Socket.IO] Error getting user info for member add:', err);
        }
      });
      
      socket.on('chat:member:remove', async (data) => {
        const { projectId, userId: removeUserId } = data;
        
        // Validate that the user has permission to remove members
        if (!isSuperAdmin && !userProjectIds.includes(projectId)) {
          return; // User doesn't have access to this project
        }
        
        io.to(`project_${projectId}`).emit('chat:member:remove', { 
          projectId, 
          userId: removeUserId 
        });
      });
      
      socket.on('message:pin', async (data) => {
        if (!canRelayToProject(data.projectId)) return;
        io.to(`project_${data.projectId}`).emit('message:pin', { ...data });
      });

      socket.on('message:unpin', async (data) => {
        if (!canRelayToProject(data.projectId)) return;
        io.to(`project_${data.projectId}`).emit('message:unpin', { ...data });
      });
      
      // --- End Event Handlers ---
    } catch (dbError) {
      console.error(`[Socket.IO] Database error for user ${socket.user.username}:`, dbError);
    }
  } catch (error) {
    console.error(`[Socket.IO] Connection error for user ${socket.user?.username || 'unknown'}:`, error);
  }
  
  // Handle user disconnect
  socket.on('disconnect', () => {
    const userId = socket.user?.id;
    if (userId) {
      // Remove user from presence tracking for all their projects
      const userInfo = connectedUsers.get(userId);
      if (userInfo && userInfo.projectIds) {
        for (const projectId of userInfo.projectIds) {
          removePresenceForProject(projectId, userId);
        }
      }
      
      // Remove user from connected users
      connectedUsers.delete(userId);
      
      // Remove user from typing indicators for all projects
      for (const [projectId, typingUsers] of typingUsersByProject.entries()) {
        if (typingUsers.has(userId)) {
          typingUsers.delete(userId);
          if (typingUsers.size === 0) {
            typingUsersByProject.delete(projectId);
          } else {
            // Broadcast updated typing list
            const users = Array.from(typingUsers.values());
            io.to(`project_${projectId}`).emit('typing:list', users);
          }
        }
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.IO server ready for real-time communication`);

  // Overdue-task job: previously existed but was never scheduled.
  // Runs hourly; creates in-app deadline notifications (deduplicated per
  // task per 24h) and sends the overdue email when SMTP is configured.
  const { notifyOverdueTasks } = require('./src/jobs/notifyOverdue');
  const runOverdueJob = () => notifyOverdueTasks().catch(err =>
    console.error('[OverdueJob] Failed:', err.message));
  setTimeout(runOverdueJob, 30 * 1000);           // shortly after startup
  setInterval(runOverdueJob, 60 * 60 * 1000);     // then hourly

  // Prune stale notifications daily (read > 90d, unread > 180d)
  const { pruneOld } = require('./src/services/notificationService');
  const runPruneJob = () => pruneOld().catch(err =>
    console.error('[NotificationPrune] Failed:', err.message));
  setTimeout(runPruneJob, 60 * 1000);
  setInterval(runPruneJob, 24 * 60 * 60 * 1000);
});