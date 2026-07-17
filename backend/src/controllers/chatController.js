const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const chatController = {};

const { Op } = require('sequelize');
const ProjectChat = require('../models/ProjectChat');
const ProjectChatMember = require('../models/ProjectChatMember');
const ProjectChatMessage = require('../models/ProjectChatMessage');
const User = require('../models/User');
const Project = require('../models/Project');
const { getUserProjectChats } = require('../utils/chatMembership');
const pool = require('../config/pool');
const fs = require('fs').promises;
const path = require('path');
const fileOrganization = require('../utils/fileOrganization');

// Get messages for a project chat
chatController.getMessages = async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user.id;

  try {
    // Get chat for this project
    const chatResult = await pool.query(
      'SELECT id FROM project_chats WHERE project_id = $1',
      [projectId]
    );

    if (chatResult.rows.length === 0) {
      return res.json({ messages: [] });
    }

    const chatId = chatResult.rows[0].id;
    
    // Get pagination parameters
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    // Get messages with enhanced user information and pagination
    const messagesResult = await pool.query(`
      SELECT 
        m.id,
        m.content,
        m.type,
        m.file_url,
        m.original_filename,
        m.file_size,
        m.mimetype,
        m.reply_to,
        m.created_at,
        m.edited_at,
        m.deleted_at,
        m.user_id,
        u.username,
        u.first_name,
        u.last_name,
        u.department,
        u.position,
        u.avatar,
        u.email,
        -- Reply user information
        reply_user.username as reply_to_username,
        reply_user.first_name as reply_to_first_name,
        reply_user.last_name as reply_to_last_name
      FROM project_chat_messages m
      JOIN users u ON m.user_id = u.id
      LEFT JOIN project_chat_messages reply_msg ON m.reply_to = reply_msg.id
      LEFT JOIN users reply_user ON reply_msg.user_id = reply_user.id
      WHERE m.chat_id = $1
      ORDER BY m.created_at ASC
      LIMIT $2 OFFSET $3
    `, [chatId, limit, offset]);

    // Deleted messages stay visible as a placeholder ("این پیام حذف شد")
    // but their content and file details are never sent to clients.
    const messages = messagesResult.rows.map(row => ({
      id: row.id,
      content: row.deleted_at ? null : row.content,
      type: row.deleted_at ? 'text' : row.type,
      file_url: row.deleted_at ? null : row.file_url,
      original_filename: row.deleted_at ? null : row.original_filename,
      file_size: row.deleted_at ? null : row.file_size,
      mimetype: row.deleted_at ? null : row.mimetype,
      reply_to: row.reply_to,
      created_at: row.created_at,
      edited_at: row.edited_at,
      deleted_at: row.deleted_at,
      user_id: row.user_id,
      user: {
        id: row.user_id,
        username: row.username,
        first_name: row.first_name,
        last_name: row.last_name,
        department: row.department,
        position: row.position,
        avatar: row.avatar,
        email: row.email
      },
      reply_to_user: row.reply_to ? {
        username: row.reply_to_username,
        first_name: row.reply_to_first_name,
        last_name: row.reply_to_last_name
      } : null
    }));
    
    res.json({ messages });
  } catch (err) {
    console.error('Error getting messages:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

chatController.sendMessage = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);
    const { content = '', type = 'text', reply_to = null } = req.body;
    const file = req.file; // ✅ Now this will be available!

    // Handle multer errors
    if (req.fileValidationError) {
      console.error('[ChatController] File validation error:', req.fileValidationError);
      return res.status(400).json({ message: req.fileValidationError });
    }

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) {
      console.error('[ChatController] Project not found:', projectId);
      return res.status(404).json({ message: 'Project not found.' });
    }
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Check membership (Super Admin or Project Admin or explicit chat member or section member)
    let isMember = false;
    if (isSuperAdmin) {
      isMember = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const SectionMembership = require('../models/SectionMembership');
      const Section = require('../models/Section');
      
      // Check if user is project admin
      const isProjectAdmin = await ProjectMembership.findOne({ 
        where: { user_id: userId, project_id: projectId, role: 'project_admin' } 
      });
      if (isProjectAdmin) {
        isMember = true;
      } else {
        // Check if user is explicit chat member
        const member = await ProjectChatMember.findOne({
          where: { chat_id: chat.id, user_id: userId, is_active: true, removed_at: null },
        });
        if (member) {
          isMember = true;
        } else {
          // Check if user has section membership in this project
          const sectionMembership = await SectionMembership.findOne({
            include: [{
              model: Section,
              where: { project_id: projectId }
            }],
            where: { user_id: userId }
          });
          if (sectionMembership) {
            isMember = true;
          }
        }
      }
    }
    
    if (!isMember) {
      console.error('[ChatController] Access denied - user is not a member');
      return res.status(403).json({ message: 'Access denied. Not a chat member.' });
    }

    // Validate input: must have content or file
    if (!content && !file) {
      console.error('[ChatController] No content or file provided');
      return res.status(400).json({ message: 'Message content or file is required.' });
    }
    
    let file_url = null;
    let messageType = type;
    
    if (file) {
      // Basic file validation
      if (!file.originalname || !file.mimetype) {
        return res.status(400).json({ message: 'Invalid file object' });
      }
      if (file.size && file.size > 10 * 1024 * 1024) {
        return res.status(400).json({ message: 'File size exceeds 10MB limit' });
      }

      // Organize file into project structure
      const filePathInfo = await fileOrganization.getChatFilePath(projectId, null, file.originalname, userId);
      await fileOrganization.ensureDirectoryExists(path.dirname(filePathInfo.absolutePath));
      const moved = await fileOrganization.moveFileToOrganizedLocation(file.path, filePathInfo.absolutePath);

      if (moved) {
        file_url = `/${filePathInfo.relativePath}`;
      } else {
        file_url = `/uploads/${file.filename}`;
        console.warn('[ChatController] File organization failed, using fallback path');
      }

      messageType = file.mimetype.startsWith('image/') ? 'image' : 'file';
    }
    
    // Create message
    const msg = await ProjectChatMessage.create({
      chat_id: chat.id,
      user_id: userId,
      content: content || null,
      type: messageType,
      file_url,
      original_filename: file ? file.originalname : null,
      file_size: file ? parseInt(file.size) : null,
      mimetype: file ? file.mimetype : null,
      reply_to: reply_to || null,
      created_at: new Date(),
    });
    
    // Fetch complete user info with all necessary fields
    const user = await User.findByPk(userId, { 
      attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name', 'department', 'position'] 
    });
    
    // Create complete message object with user information
    const messageObj = {
      id: msg.id,
      chat_id: msg.chat_id,
      user_id: msg.user_id,
      content: msg.content,
      type: msg.type,
      file_url: msg.file_url,
      original_filename: msg.original_filename,
      file_size: msg.file_size,
      mimetype: msg.mimetype,
      reply_to: msg.reply_to,
      created_at: msg.created_at,
      edited_at: msg.edited_at,
      deleted_at: msg.deleted_at,
      user: user ? user.toJSON() : null,
      reply_to_user: null
    };
    

    
    // Add reply_to_user information if this is a reply
    if (msg.reply_to) {
      const replyMessage = await ProjectChatMessage.findByPk(msg.reply_to);
      if (replyMessage) {
        const replyUser = await User.findByPk(replyMessage.user_id, {
          attributes: ['username', 'first_name', 'last_name']
        });
        if (replyUser) {
          messageObj.reply_to_user = {
            username: replyUser.username,
            first_name: replyUser.first_name,
            last_name: replyUser.last_name
          };
        }
      }
    }
    
    // Emit Socket.IO event for real-time updates
    try {
      const io = global.io;
      if (io) {
        const roomName = `project_${projectId}`;
        const messageData = {
          id: messageObj.id,
          content: messageObj.content,
          user_id: messageObj.user_id,
          projectId: projectId,
          chat_id: chat.id,
          created_at: messageObj.created_at,
          type: messageObj.type,
          file_url: messageObj.file_url,
          original_filename: messageObj.original_filename,
          file_size: messageObj.file_size,
          mimetype: messageObj.mimetype,
          reply_to: messageObj.reply_to,
          edited_at: messageObj.edited_at,
          deleted_at: messageObj.deleted_at,
          user: {
            id: user.id,
            username: user.username,
            first_name: user.first_name,
            last_name: user.last_name
          },
          reply_to_user: messageObj.reply_to_user
        };
        io.to(roomName).emit('message:new', messageData);
      } else {
        console.error('[ChatController] IO instance not available');
      }
    } catch (socketError) {
      console.error('[ChatController] Socket.IO error:', socketError);
      // Don't fail the request if Socket.IO fails
    }

    // @mention notifications: only for mentioned users who can access the
    // project (chat messages are otherwise NOT inbox notifications)
    try {
      if (messageObj.content) {
        const { resolveMentions, userCanAccessProject } = require('../utils/mentions');
        const notificationService = require('../services/notificationService');
        const mentioned = await resolveMentions(messageObj.content);
        for (const m of mentioned) {
          if (String(m.id) === String(userId)) continue;
          if (!(await userCanAccessProject(m.id, projectId))) continue;
          await notificationService.notify(m.id, {
            type: 'mention',
            message: `${user.username} mentioned you in the chat of project "${project.name}"`,
            messageFa: `${user.username} در چت پروژه «${project.name}» از شما نام برد`,
            link: `/projects/${projectId}/chat`,
            actorId: userId,
            entityType: 'chat_message',
            entityId: messageObj.id,
            projectId,
          });
        }
      }
    } catch (mentionErr) {
      console.error('[ChatController] Mention notification error:', mentionErr);
    }

    res.status(201).json({ message: messageObj });
  } catch (err) {
    console.error('[ChatController] Error in sendMessage:', err);
    
    // Clean up uploaded file if there was an error
    if (req.file && req.file.path) {
      try {
        await fs.unlink(req.file.path);
        console.log('[ChatController] Cleaned up uploaded file due to error');
      } catch (cleanupError) {
        console.error('[ChatController] Failed to cleanup file after error:', cleanupError);
      }
    }
    
    res.status(500).json({ message: 'Error sending message', error: err.message });
  }
};
chatController.editMessage = async (req, res) => {
  try {
    const { projectId, id: messageId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);
    const { content = '', type = 'text' } = req.body;
    const file = req.file;

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Validate message existence
    const message = await ProjectChatMessage.findByPk(messageId);
    if (!message || message.chat_id !== chat.id) {
      return res.status(404).json({ message: 'Message not found in this chat.' });
    }
    if (message.deleted_at) {
      return res.status(400).json({ message: 'Cannot edit a deleted message.' });
    }

    // Check if user is sender, Project Admin, or Super Admin
    let isAllowed = false;
    if (isSuperAdmin) {
      isAllowed = true;
    } else if (message.user_id === userId) {
      isAllowed = true;
    } else {
      // Check if user is Project Admin
      const ProjectMembership = require('../models/ProjectMembership');
      const membership = await ProjectMembership.findOne({ where: { user_id: userId, project_id: projectId, role: 'project_admin' } });
      if (membership) isAllowed = true;
    }
    if (!isAllowed) {
      return res.status(403).json({ message: 'Access denied. You cannot edit this message.' });
    }

    // Validate input
    if (!content && !file) {
      return res.status(400).json({ message: 'Message content or file is required.' });
    }
    let file_url = message.file_url;
    let messageType = type;
    if (file) {
      if (file.size === 0) {
        return res.status(400).json({ message: 'Uploaded file is empty.' });
      }
      if (file.mimetype === 'text/html') {
        return res.status(400).json({ message: 'Uploading HTML files is not allowed.' });
      }
      if (type === 'image' && !file.mimetype.startsWith('image/')) {
        return res.status(400).json({ message: 'File is not a valid image.' });
      }
      file_url = `/uploads/${file.filename}`;
      messageType = type === 'image' ? 'image' : 'file';
    }
    // Update message
    message.content = content || null;
    message.type = messageType;
    message.file_url = file_url;
    message.edited_at = new Date();
    await message.save();
    // Fetch user info
    const user = await User.findByPk(message.user_id, { attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'] });
    const messageObj = message.toJSON();
    messageObj.user = user;
    res.json({ message: messageObj });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.deleteMessage = async (req, res) => {
  try {
    const { projectId, id: messageId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Validate message existence
    const message = await ProjectChatMessage.findByPk(messageId);
    if (!message || message.chat_id !== chat.id) {
      return res.status(404).json({ message: 'Message not found in this chat.' });
    }
    if (message.deleted_at) {
      return res.status(400).json({ message: 'Message already deleted.' });
    }

    // Only the message owner may delete their own message — admins and
    // super admin included cannot delete other people's messages.
    if (message.user_id !== userId) {
      return res.status(403).json({ message: 'فقط فرستنده پیام می‌تواند پیام خود را حذف کند.' });
    }

    // Delete physical file if message contains a file
    let fileDeleted = false;
    if (message.file_url && message.file_url.startsWith('/')) {
      try {
        const { deleteSingleChatMessageFile } = require('../utils/fileCleanup');
        try {
          fileDeleted = await deleteSingleChatMessageFile(messageId, pool);
          console.log('[ChatController] File cleanup completed, file deleted:', fileDeleted);
        } catch (fileError) {
          console.error('[ChatController] File cleanup error:', fileError);
          // Continue with message deletion even if file cleanup fails
        }
      } catch (fileError) {
        console.error('[ChatController] File deletion error:', fileError);
        // Continue with message deletion even if file deletion fails
      }
    }

    // Soft-delete the message (if not already done by file cleanup)
    if (!fileDeleted) {
      message.deleted_at = new Date();
      await message.save();
    }

    // Record the deletion in the chat audit log (visible to project admins
    // via the audit log modal)
    try {
      const ProjectChatAuditLog = require('../models/ProjectChatAuditLog');
      await ProjectChatAuditLog.create({
        chat_id: chat.id,
        action: 'MESSAGE_DELETED',
        actor_id: userId,
        target_user_id: message.user_id,
        details: {
          message_id: messageId,
          had_file: !!message.file_url,
          deleted_at: message.deleted_at || new Date()
        }
      });
    } catch (auditErr) {
      console.error('[ChatController] Failed to write delete audit log:', auditErr);
    }

    // Broadcast the deletion from the server so all clients show the
    // "message deleted" placeholder immediately
    try {
      if (global.io) {
        global.io.to(`project_${projectId}`).emit('message:delete', {
          id: messageId,
          messageId,
          projectId,
          deleted_at: message.deleted_at || new Date()
        });
      }
    } catch (socketErr) {
      console.error('[ChatController] Socket.IO error broadcasting delete:', socketErr);
    }

    res.json({
      success: true,
      message: 'Message deleted.',
      fileDeleted
    });
  } catch (err) {
    console.error('[ChatController] Error deleting message:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.getMembers = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Check membership (Super Admin or Project Admin or explicit chat member)
    let isMember = false;
    if (isSuperAdmin) {
      isMember = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const isProjectAdmin = await ProjectMembership.findOne({
        where: { user_id: userId, project_id: projectId, role: 'project_admin' }
      });
      if (isProjectAdmin) {
        isMember = true;
      } else {
        const member = await ProjectChatMember.findOne({
          where: { chat_id: chat.id, user_id: userId, is_active: true, removed_at: null },
        });
        if (member) isMember = true;
      }
    }
    if (!isMember) return res.status(403).json({ message: 'Access denied. Not a chat member.' });

    // Get all active chat members (including default members)
    const SectionMembership = require('../models/SectionMembership');
    const sectionMembers = await SectionMembership.findAll({
      where: { section_id: { [Op.ne]: null } },
      attributes: ['user_id', 'section_id'],
    });
    // Get all users with at least one section membership in this project
    const sectionIds = (await require('../models/Section').findAll({ where: { project_id: projectId }, attributes: ['id'] })).map(s => s.id);
    const defaultMemberIds = sectionMembers.filter(sm => sectionIds.includes(sm.section_id)).map(sm => sm.user_id);
    // Get all explicit chat members (added by Super Admin or Project Admin)
    const chatMembers = await ProjectChatMember.findAll({
      where: { chat_id: chat.id, is_active: true, removed_at: null },
      attributes: ['user_id', 'added_by', 'added_at'],
    });
    const explicitMemberIds = chatMembers.map(m => m.user_id);
    // Union of default and explicit members
    let allMemberIds = Array.from(new Set([...defaultMemberIds, ...explicitMemberIds]));

    // Always include Super Admin
    const superAdminUser = await User.findOne({ where: { username: SUPER_ADMIN_USERNAME }, attributes: ['id'] });
    if (superAdminUser && !allMemberIds.includes(superAdminUser.id)) {
      allMemberIds.push(superAdminUser.id);
    }

    // Always include all Project Admins for this project
    const ProjectMembership = require('../models/ProjectMembership');
    const projectAdmins = await ProjectMembership.findAll({
      where: { project_id: projectId, role: 'project_admin' },
      attributes: ['user_id']
    });
    for (const admin of projectAdmins) {
      if (!allMemberIds.includes(admin.user_id)) {
        allMemberIds.push(admin.user_id);
      }
    }

    // Fetch user info
    const users = await User.findAll({ where: { id: allMemberIds }, attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'] });
    res.json({ members: users });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.addMember = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { user_id: addUserId, accessLevel = 'read_write' } = req.body;
    const actorId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Validate user to add
    const userToAdd = await User.findByPk(addUserId);
    if (!userToAdd) return res.status(404).json({ message: 'User to add not found.' });

    // Check permission
    let canAdd = false;
    if (isSuperAdmin) {
      canAdd = true;
    } else {
      // Project Admin can only add users with at least one section membership in their project
      const ProjectMembership = require('../models/ProjectMembership');
      const SectionMembership = require('../models/SectionMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ where: { user_id: actorId, project_id: projectId, role: 'project_admin' } });
      if (isProjectAdmin) {
        // Check if user to add has at least one section membership in this project
        const sectionIds = (await require('../models/Section').findAll({ where: { project_id: projectId }, attributes: ['id'] })).map(s => s.id);
        const hasSection = await SectionMembership.findOne({ where: { user_id: addUserId, section_id: sectionIds } });
        if (hasSection) canAdd = true;
      }
    }
    if (!canAdd) return res.status(403).json({ message: 'Access denied. You cannot add this user.' });

    // Prevent adding if already an active member
    const alreadyMember = await ProjectChatMember.findOne({ where: { chat_id: chat.id, user_id: addUserId, is_active: true, removed_at: null } });
    if (alreadyMember) return res.status(400).json({ message: 'User is already an active chat member.' });

    // Add member with access level
    const newMember = await ProjectChatMember.create({
      chat_id: chat.id,
      user_id: addUserId,
      added_by: actorId,
      added_at: new Date(),
      is_active: true,
      removed_at: null,
      access_level: accessLevel, // Store the access level
    });
    // Fetch user info
    const user = await User.findByPk(addUserId, { attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'] });
    res.status(201).json({ member: user });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.removeMember = async (req, res) => {
  try {
    const { projectId, userId: removeUserId } = req.params;
    const actorId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Validate user to remove
    const userToRemove = await User.findByPk(removeUserId);
    if (!userToRemove) return res.status(404).json({ message: 'User to remove not found.' });

    // Prevent project admin from removing super admin
    if (isSuperAdminUser(userToRemove) && !isSuperAdmin) {
      return res.status(403).json({ message: 'Access denied. Only Super Admin can remove themselves from chat members.' });
    }

    // Check permission
    let canRemove = false;
    if (isSuperAdmin) {
      canRemove = true;
    } else {
      // Project Admin can only remove users with at least one section membership in their project
      const ProjectMembership = require('../models/ProjectMembership');
      const SectionMembership = require('../models/SectionMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ where: { user_id: actorId, project_id: projectId, role: 'project_admin' } });
      if (isProjectAdmin) {
        // Check if user to remove has at least one section membership in this project
        const sectionIds = (await require('../models/Section').findAll({ where: { project_id: projectId }, attributes: ['id'] })).map(s => s.id);
        const hasSection = await SectionMembership.findOne({ where: { user_id: removeUserId, section_id: sectionIds } });
        if (hasSection) canRemove = true;
      }
    }
    if (!canRemove) return res.status(403).json({ message: 'Access denied. You cannot remove this user.' });

    // Prevent removing if not an active member
    const member = await ProjectChatMember.findOne({ where: { chat_id: chat.id, user_id: removeUserId, is_active: true, removed_at: null } });
    if (!member) return res.status(400).json({ message: 'User is not an active chat member.' });

    // Soft-remove member
    member.is_active = false;
    member.removed_at = new Date();
    await member.save();
    res.json({ success: true, message: 'User removed from chat.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.getPins = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);
    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);
    if (!chat) return res.status(404).json({ message: 'Chat not found for this project.' });
    // Check membership (Super Admin or Project Admin or explicit chat member)
    let isMember = false;
    if (isSuperAdmin) {
      isMember = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ where: { user_id: userId, project_id: projectId, role: 'project_admin' } });
      if (isProjectAdmin) {
        isMember = true;
      } else {
        const member = await ProjectChatMember.findOne({
          where: { chat_id: chat.id, user_id: userId, is_active: true, removed_at: null },
        });
        if (member) isMember = true;
      }
    }
    if (!isMember) return res.status(403).json({ message: 'Access denied. Not a chat member.' });
    // Get all pins for this chat
    const ProjectChatPin = require('../models/ProjectChatPin');
    const pins = await ProjectChatPin.findAll({
      where: { chat_id: chat.id },
      order: [['pinned_at', 'DESC']],
    });
    // Fetch pinned messages and user info
    const messageIds = pins.map(pin => pin.message_id);
    const messages = await ProjectChatMessage.findAll({
      where: { id: messageIds },
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'] }],
    });
    res.json({ pins: messages });
  } catch (err) {
    console.error('[getPins] ERROR:', err);
    res.status(500).json({ message: 'Server error', error: err.message, stack: err.stack });
  }
};
chatController.pinMessage = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { message_id } = req.body;
    const actorId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Validate message existence
    const message = await ProjectChatMessage.findByPk(message_id);
    if (!message || message.chat_id !== chat.id) {
      return res.status(404).json({ message: 'Message not found in this chat.' });
    }

    // Check permission: only Super Admin or Project Admin
    let canPin = false;
    if (isSuperAdmin) {
      canPin = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ where: { user_id: actorId, project_id: projectId, role: 'project_admin' } });
      if (isProjectAdmin) canPin = true;
    }
    if (!canPin) return res.status(403).json({ message: 'Access denied. Only Super Admin or Project Admin can pin messages.' });

    // Prevent pinning if already pinned
    const ProjectChatPin = require('../models/ProjectChatPin');
    const alreadyPinned = await ProjectChatPin.findOne({ where: { chat_id: chat.id, message_id } });
    if (alreadyPinned) return res.status(400).json({ message: 'Message is already pinned.' });

    // Pin the message
    const pin = await ProjectChatPin.create({
      chat_id: chat.id,
      message_id,
      pinned_by: actorId,
      pinned_at: new Date(),
    });
    // Fetch pinned message info
    const user = await User.findByPk(message.user_id, { attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'] });
    const messageObj = message.toJSON();
    messageObj.user = user;
    res.status(201).json({ pin: messageObj });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.unpinMessage = async (req, res) => {
  try {
    const { projectId, messageId } = req.params;
    const actorId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Validate pin existence
    const ProjectChatPin = require('../models/ProjectChatPin');
    const pin = await ProjectChatPin.findOne({ where: { chat_id: chat.id, message_id: messageId } });
    if (!pin) return res.status(404).json({ message: 'Pin not found for this message.' });

    // Check permission: only Super Admin or Project Admin
    let canUnpin = false;
    if (isSuperAdmin) {
      canUnpin = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ where: { user_id: actorId, project_id: projectId, role: 'project_admin' } });
      if (isProjectAdmin) canUnpin = true;
    }
    if (!canUnpin) return res.status(403).json({ message: 'Access denied. Only Super Admin or Project Admin can unpin messages.' });

    // Remove the pin
    await pin.destroy();
    res.json({ success: true, message: 'Message unpinned.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
chatController.getAuditLog = async (req, res) => {
  try {
    const { projectId } = req.params;
    const actorId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Check permission: only Super Admin or Project Admin
    let canView = false;
    if (isSuperAdmin) {
      canView = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ where: { user_id: actorId, project_id: projectId, role: 'project_admin' } });
      if (isProjectAdmin) canView = true;
    }
    if (!canView) return res.status(403).json({ message: 'Access denied. Only Super Admin or Project Admin can view audit log.' });

    // Get audit log entries
    const ProjectChatAuditLog = require('../models/ProjectChatAuditLog');
    const logs = await ProjectChatAuditLog.findAll({
      where: { chat_id: chat.id },
      order: [['timestamp', 'DESC']],
    });
    // Fetch actor and target user info
    const userIds = Array.from(new Set(logs.flatMap(log => [log.actor_id, log.target_user_id].filter(Boolean))));
    const users = await User.findAll({ where: { id: userIds }, attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'] });
    const userMap = Object.fromEntries(users.map(u => [u.id, u]));
    const logsWithUsers = logs.map(log => {
      const logObj = log.toJSON();
      logObj.actor = userMap[logObj.actor_id] || null;
      logObj.target_user = logObj.target_user_id ? (userMap[logObj.target_user_id] || null) : null;
      return logObj;
    });
    res.json({ audit: logsWithUsers });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get all project chats that the current user has access to
chatController.getUserProjectChats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's project chats
    const projectChats = await getUserProjectChats(userId);
    
    // Add unread message counts for each chat
    const chatsWithUnreadCounts = await Promise.all(
      projectChats.map(async (chat) => {
        try {
          // Get unread message count (messages after user's last read)
          const unreadCount = await ProjectChatMessage.count({
            where: {
              chat_id: chat.chat_id,
              created_at: { [Op.gt]: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours for demo
            }
          });
          
          return {
            ...chat,
            unread_count: unreadCount
          };
        } catch (err) {
          console.error('Error getting unread count for chat:', chat.chat_id, err);
          return {
            ...chat,
            unread_count: 0
          };
        }
      })
    );
    
    res.json(chatsWithUnreadCounts);
  } catch (err) {
    console.error('Error getting user project chats:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Add reaction to a message
chatController.addReaction = async (req, res) => {
  try {
    const { projectId, id: messageId } = req.params;
    const { reaction } = req.body;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Check membership (Super Admin can always react)
    let isMember = false;
    if (isSuperAdmin) {
      isMember = true;
    } else {
      const member = await ProjectChatMember.findOne({
        where: { chat_id: chat.id, user_id: userId, is_active: true, removed_at: null },
      });
      if (member) isMember = true;
    }
    if (!isMember) return res.status(403).json({ message: 'Access denied. Not a chat member.' });

    // Validate message exists
    const message = await ProjectChatMessage.findOne({
      where: { id: messageId, chat_id: chat.id, deleted_at: null }
    });
    if (!message) return res.status(404).json({ message: 'Message not found.' });

    // Validate reaction
    if (!reaction || typeof reaction !== 'string') {
      return res.status(400).json({ message: 'Valid reaction is required.' });
    }

    // Check if user already reacted with this reaction
    const existingReaction = await ProjectChatMessage.findOne({
      where: {
        id: messageId,
        reactions: { [userId]: reaction }
      }
    });

    if (existingReaction) {
      return res.status(400).json({ message: 'You have already reacted with this emoji.' });
    }

    // Add reaction to message
    const currentReactions = message.reactions || {};
    currentReactions[userId] = reaction;
    
    await message.update({ reactions: currentReactions });

    // Emit socket event for real-time updates
    const io = global.io;
    if (io) {
      io.to(`project_${projectId}`).emit('message_reaction_added', {
        messageId,
        userId,
        reaction,
        user: { id: req.user.id, username: req.user.username }
      });
    }

    res.json({ success: true, message: 'Reaction added successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Remove reaction from a message
chatController.removeReaction = async (req, res) => {
  try {
    const { projectId, id: messageId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project and chat existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    // Check membership (Super Admin can always react)
    let isMember = false;
    if (isSuperAdmin) {
      isMember = true;
    } else {
      const member = await ProjectChatMember.findOne({
        where: { chat_id: chat.id, user_id: userId, is_active: true, removed_at: null },
      });
      if (member) isMember = true;
    }
    if (!isMember) return res.status(403).json({ message: 'Access denied. Not a chat member.' });

    // Validate message exists
    const message = await ProjectChatMessage.findOne({
      where: { id: messageId, chat_id: chat.id, deleted_at: null }
    });
    if (!message) return res.status(404).json({ message: 'Message not found.' });

    // Check if user has a reaction to remove
    const currentReactions = message.reactions || {};
    if (!currentReactions[userId]) {
      return res.status(400).json({ message: 'No reaction found to remove.' });
    }

    // Remove reaction
    const removedReaction = currentReactions[userId];
    delete currentReactions[userId];
    
    await message.update({ reactions: currentReactions });

    // Emit socket event for real-time updates
    const io = global.io;
    if (io) {
      io.to(`project_${projectId}`).emit('message_reaction_removed', {
        messageId,
        userId,
        reaction: removedReaction,
        user: { id: req.user.id, username: req.user.username }
      });
    }

    res.json({ success: true, message: 'Reaction removed successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Check user's chat access level for a project
chatController.getChatAccess = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    
    // Ensure chat exists for this project
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);

    let accessLevel = 'none';
    let canSendMessages = false;
    let canEditMessages = false;
    let canDeleteMessages = false;
    let canPinMessages = false;
    let canManageMembers = false;

    // Super Admin has full access
    if (isSuperAdmin) {
      accessLevel = 'admin';
      canSendMessages = true;
      canEditMessages = true;
      canDeleteMessages = true;
      canPinMessages = true;
      canManageMembers = true;
    } else {
      // Check if user is Project Admin
      const ProjectMembership = require('../models/ProjectMembership');
      const projectMembership = await ProjectMembership.findOne({ 
        where: { user_id: userId, project_id: projectId, role: 'project_admin' } 
      });
      
      if (projectMembership) {
        accessLevel = 'project_admin';
        canSendMessages = true;
        canEditMessages = true;
        canDeleteMessages = true;
        canPinMessages = true;
        canManageMembers = true;
      } else {
        // Check if user is explicit chat member
        const chatMember = await ProjectChatMember.findOne({
          where: { chat_id: chat.id, user_id: userId, is_active: true, removed_at: null },
        });
        
        if (chatMember) {
          accessLevel = chatMember.access_level || 'read_write';
          canSendMessages = accessLevel === 'read_write' || accessLevel === 'admin';
          canEditMessages = false; // Chat members can only edit their own messages
          canDeleteMessages = false; // Chat members can only delete their own messages
          canPinMessages = false;
          canManageMembers = false;
        } else {
          // Check if user has section access (read-only)
          const sectionMemberCheck = await pool.query(`
            SELECT sm.access_level FROM section_memberships sm
            JOIN sections s ON sm.section_id = s.id
            WHERE s.project_id = $1 AND sm.user_id = $2
          `, [projectId, userId]);

          if (sectionMemberCheck.rows.length > 0) {
            const userAccessLevel = sectionMemberCheck.rows[0].access_level;
            accessLevel = userAccessLevel;
            
            // Read-only users can only view
            if (userAccessLevel === 'read_only') {
              canSendMessages = false;
              canEditMessages = false;
              canDeleteMessages = false;
              canPinMessages = false;
              canManageMembers = false;
            } else if (userAccessLevel === 'read_write') {
              canSendMessages = true;
              canEditMessages = false; // Can only edit own messages
              canDeleteMessages = false; // Can only delete own messages
              canPinMessages = false;
              canManageMembers = false;
            } else if (userAccessLevel === 'admin') {
              canSendMessages = true;
              canEditMessages = true;
              canDeleteMessages = true;
              canPinMessages = true;
              canManageMembers = true;
            }
          }
        }
      }
    }

    res.json({
      accessLevel,
      canSendMessages,
      canEditMessages,
      canDeleteMessages,
      canPinMessages,
      canManageMembers
    });
  } catch (err) {
    console.error('Error getting chat access:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get available users for adding to chat (users not already in project)
chatController.getAvailableUsers = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    const isSuperAdmin = isSuperAdminUser(req.user);

    // Validate project existence
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });

    // Check permission (Super Admin or Project Admin)
    let canAddUsers = false;
    if (isSuperAdmin) {
      canAddUsers = true;
    } else {
      const ProjectMembership = require('../models/ProjectMembership');
      const isProjectAdmin = await ProjectMembership.findOne({ 
        where: { user_id: userId, project_id: projectId, role: 'project_admin' } 
      });
      if (isProjectAdmin) canAddUsers = true;
    }
    
    if (!canAddUsers) {
      return res.status(403).json({ message: 'Access denied. Only Super Admin or Project Admin can add users.' });
    }

    // Get all users
    const allUsers = await User.findAll({
      attributes: ['id', 'username', 'email', 'avatar', 'first_name', 'last_name'],
      where: { username: { [Op.ne]: SUPER_ADMIN_USERNAME } } // Exclude super admin from list
    });

    // Get current project members (section members + explicit chat members)
    const SectionMembership = require('../models/SectionMembership');
    const sectionIds = (await require('../models/Section').findAll({ 
      where: { project_id: projectId }, 
      attributes: ['id'] 
    })).map(s => s.id);
    
    const sectionMembers = await SectionMembership.findAll({
      where: { section_id: sectionIds },
      attributes: ['user_id']
    });
    
    const { ensureProjectChat } = require('../utils/chatMembership');
    const chat = await ensureProjectChat(projectId);
    
    const chatMembers = await ProjectChatMember.findAll({
      where: { chat_id: chat.id, is_active: true, removed_at: null },
      attributes: ['user_id']
    });

    // Get project admins
    const ProjectMembership = require('../models/ProjectMembership');
    const projectAdmins = await ProjectMembership.findAll({
      where: { project_id: projectId, role: 'project_admin' },
      attributes: ['user_id']
    });

    // Combine all current members
    const currentMemberIds = new Set([
      ...sectionMembers.map(sm => sm.user_id),
      ...chatMembers.map(cm => cm.user_id),
      ...projectAdmins.map(pa => pa.user_id)
    ]);

    // Filter out current members
    const availableUsers = allUsers.filter(user => !currentMemberIds.has(user.id));

    res.json({ users: availableUsers });
  } catch (err) {
    console.error('Error getting available users:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = chatController; 