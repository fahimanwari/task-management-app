const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('./superAdmin');
const pool = require('../config/pool');
const ProjectChat = require('../models/ProjectChat');
const ProjectChatMember = require('../models/ProjectChatMember');
const Project = require('../models/Project');
const User = require('../models/User');

/**
 * Automatically add user to project chat when they get section access
 * @param {string} userId - The user ID
 * @param {string} sectionId - The section ID
 */
async function addUserToProjectChat(userId, sectionId) {
  try {
    // Get the project ID for this section
    const projectRes = await pool.query(
      'SELECT project_id FROM sections WHERE id = $1',
      [sectionId]
    );

    if (projectRes.rows.length === 0) {
      console.log(`Section ${sectionId} not found`);
      return;
    }

    const projectId = projectRes.rows[0].project_id;
    console.log(`Adding user ${userId} to chat for project ${projectId}`);

    // Get or create chat for this project
    let chatRes = await pool.query(
      'SELECT id FROM project_chats WHERE project_id = $1',
      [projectId]
    );

    let chatId;
    if (chatRes.rows.length === 0) {
      const newChatRes = await pool.query(
        'INSERT INTO project_chats (id, project_id, created_at) VALUES (gen_random_uuid(), $1, NOW()) RETURNING id',
        [projectId]
      );
      chatId = newChatRes.rows[0].id;
      console.log(`Created new chat ${chatId} for project ${projectId}`);
    } else {
      chatId = chatRes.rows[0].id;
    }

    // Check if user is already a chat member
    const existingMemberRes = await pool.query(
      'SELECT id FROM project_chat_members WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );

    if (existingMemberRes.rows.length === 0) {
      await pool.query(
        'INSERT INTO project_chat_members (id, chat_id, user_id, added_by, added_at, is_active) VALUES (gen_random_uuid(), $1, $2, $2, NOW(), true)',
        [chatId, userId]
      );
      console.log(`Added user ${userId} to chat ${chatId}`);

      // Log in audit
      await pool.query(
        'INSERT INTO project_chat_audit_log (id, chat_id, action, actor_id, target_user_id, timestamp, details) VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), $5)',
        [chatId, 'auto_add_member', userId, userId, JSON.stringify({ reason: 'section_access_granted', section_id: sectionId })]
      );
    } else {
      console.log(`User ${userId} already member of chat ${chatId}`);
    }
  } catch (err) {
    console.error('Error adding user to project chat:', err);
  }
}

/**
 * Add user to a project's chat directly by project ID
 * (used by project-level member access, where there is no single section)
 * @param {string} userId - The user ID
 * @param {string} projectId - The project ID
 * @param {string} reason - Audit reason
 */
async function addUserToChatByProjectId(userId, projectId, reason = 'project_access_granted') {
  try {
    let chatRes = await pool.query(
      'SELECT id FROM project_chats WHERE project_id = $1',
      [projectId]
    );

    let chatId;
    if (chatRes.rows.length === 0) {
      const newChatRes = await pool.query(
        'INSERT INTO project_chats (id, project_id, created_at) VALUES (gen_random_uuid(), $1, NOW()) RETURNING id',
        [projectId]
      );
      chatId = newChatRes.rows[0].id;
    } else {
      chatId = chatRes.rows[0].id;
    }

    const existingMemberRes = await pool.query(
      'SELECT id, is_active FROM project_chat_members WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );

    if (existingMemberRes.rows.length === 0) {
      await pool.query(
        'INSERT INTO project_chat_members (id, chat_id, user_id, added_by, added_at, is_active) VALUES (gen_random_uuid(), $1, $2, $2, NOW(), true)',
        [chatId, userId]
      );
      await pool.query(
        'INSERT INTO project_chat_audit_log (id, chat_id, action, actor_id, target_user_id, timestamp, details) VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), $5)',
        [chatId, 'auto_add_member', userId, userId, JSON.stringify({ reason, project_id: projectId })]
      );
    } else if (existingMemberRes.rows[0].is_active === false) {
      // Re-activate a previously removed member
      await pool.query(
        'UPDATE project_chat_members SET is_active = true, removed_at = NULL WHERE chat_id = $1 AND user_id = $2',
        [chatId, userId]
      );
    }
  } catch (err) {
    console.error('Error adding user to project chat (by project):', err);
  }
}

/**
 * Remove user from project chat when they lose all section access
 * @param {string} userId - The user ID
 * @param {string} projectId - The project ID
 */
async function removeUserFromProjectChat(userId, projectId) {
  try {
    // Check if user still has access to any section in this project
    const sectionAccessRes = await pool.query(`
      SELECT COUNT(*) as access_count
      FROM section_memberships sm
      JOIN sections s ON sm.section_id = s.id
      WHERE s.project_id = $1 AND sm.user_id = $2
    `, [projectId, userId]);

    const accessCount = parseInt(sectionAccessRes.rows[0].access_count);

    if (accessCount === 0) {
      const chatRes = await pool.query(
        'SELECT id FROM project_chats WHERE project_id = $1',
        [projectId]
      );

      if (chatRes.rows.length > 0) {
        const chatId = chatRes.rows[0].id;

        await pool.query(
          'UPDATE project_chat_members SET is_active = false, removed_at = NOW() WHERE chat_id = $1 AND user_id = $2',
          [chatId, userId]
        );
        console.log(`Removed user ${userId} from chat ${chatId} (no section access)`);

        await pool.query(
          'INSERT INTO project_chat_audit_log (id, chat_id, action, actor_id, target_user_id, timestamp, details) VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), $5)',
          [chatId, 'auto_remove_member', userId, userId, JSON.stringify({ reason: 'no_section_access' })]
        );
      }
    }
  } catch (err) {
    console.error('Error removing user from project chat:', err);
  }
}

/**
 * Get all project chats that a user has access to
 * @param {string} userId - The user ID
 * @returns {Array} Array of project chat objects
 */
async function getUserProjectChats(userId) {
  try {
    const chatsRes = await pool.query(`
      SELECT DISTINCT pc.id as chat_id, pc.project_id, p.name as project_name
      FROM project_chat_members pcm
      JOIN project_chats pc ON pcm.chat_id = pc.id
      JOIN projects p ON pc.project_id = p.id
      WHERE pcm.user_id = $1 AND pcm.is_active = true
    `, [userId]);
    return chatsRes.rows;
  } catch (err) {
    console.error('Error getting user project chats:', err);
    return [];
  }
}

// Function to ensure chat exists for a project
async function ensureProjectChat(projectId) {
  try {
    let chat = await ProjectChat.findOne({ where: { project_id: projectId } });
    if (!chat) {
      chat = await ProjectChat.create({
        project_id: projectId,
        created_at: new Date()
      });
      console.log(`[ChatMembership] Created chat for project ${projectId}`);
    }
    return chat;
  } catch (error) {
    console.error('[ChatMembership] Error ensuring project chat:', error);
    throw error;
  }
}

// Function to add Super Admin to all project chats
async function addSuperAdminToAllChats() {
  try {
    const superAdmin = await User.findOne({ where: { username: SUPER_ADMIN_USERNAME } });
    if (!superAdmin) {
      console.log('[ChatMembership] Super admin user not found');
      return;
    }

    const projects = await Project.findAll();

    for (const project of projects) {
      const chat = await ensureProjectChat(project.id);

      const existingMember = await ProjectChatMember.findOne({
        where: {
          chat_id: chat.id,
          user_id: superAdmin.id,
          is_active: true,
          removed_at: null
        }
      });

      if (!existingMember) {
        await ProjectChatMember.create({
          chat_id: chat.id,
          user_id: superAdmin.id,
          added_by: superAdmin.id,
          added_at: new Date(),
          is_active: true
        });
        console.log(`[ChatMembership] Added Super Admin to chat for project ${project.id}`);
      }
    }
  } catch (error) {
    console.error('[ChatMembership] Error adding Super Admin to chats:', error);
  }
}

module.exports = {
  addUserToProjectChat,
  addUserToChatByProjectId,
  removeUserFromProjectChat,
  getUserProjectChats,
  ensureProjectChat,
  addSuperAdminToAllChats
};
