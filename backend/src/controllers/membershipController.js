const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const pool = require('../config/pool');
const ProjectMembershipModel = require('../models/ProjectMembership');
const SectionMembershipModel = require('../models/SectionMembership');
const AuditService = require('../services/auditService');
const TaskAssignmentHandler = require('../utils/taskAssignmentHandler');
const { addUserToProjectChat, addUserToChatByProjectId, removeUserFromProjectChat } = require('../utils/chatMembership');
const { renderEmailTemplate, sendEmail } = require('../utils/email');
const User = require('../models/User');

// Project Membership Functions
exports.assignUserToProject = async (req, res) => {
  const { projectId } = req.params;
  const { userId } = req.body;

  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ success: false, message: 'Only Super Admin can assign Project Admins' });
  }

  try {
    const [userCheck, projectCheck] = await Promise.all([
      pool.query('SELECT id, username, email FROM users WHERE id = $1', [userId]),
      pool.query('SELECT id, name FROM projects WHERE id = $1', [projectId])
    ]);

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const existingCheck = await pool.query(
      'SELECT id FROM project_memberships WHERE user_id = $1 AND project_id = $2',
      [userId, projectId]
    );
    if (existingCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'User is already a Project Admin for this project' });
    }

    const newMembership = ProjectMembershipModel.createPlain({ user_id: userId, project_id: projectId });
    await pool.query(
      'INSERT INTO project_memberships (id, user_id, project_id, role, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [newMembership.id, newMembership.user_id, newMembership.project_id, newMembership.role, newMembership.created_at, newMembership.updated_at]
    );

    try {
      await AuditService.logMembershipAssignment(req, 'project', projectId, userId, 'project_admin');
    } catch (auditErr) {
      console.error('[assignUserToProject] Audit log failed:', auditErr);
    }

    // In-app notifications: the new admin + the other existing admins
    {
      const notificationService = require('../services/notificationService');
      const projectName = projectCheck.rows[0].name;
      const newAdminName = userCheck.rows[0].username;
      await notificationService.notify(userId, {
        type: 'assignment',
        message: `You were assigned as Project Admin of "${projectName}"`,
        messageFa: `شما به عنوان مدیر پروژه «${projectName}» تعیین شدید`,
        link: `/projects/${projectId}/details`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
      const otherAdminIds = (await notificationService.getProjectAdminIds(projectId))
        .filter(idStr => String(idStr) !== String(userId));
      await notificationService.notifyMany(otherAdminIds, {
        type: 'other',
        message: `${newAdminName} became Project Admin of "${projectName}"`,
        messageFa: `${newAdminName} به عنوان مدیر پروژه «${projectName}» اضافه شد`,
        link: `/projects/${projectId}/details`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
    }

    try {
      const user = userCheck.rows[0];
      const project = projectCheck.rows[0];
      if (user.email) {
        const language = user.language || 'en';
        const html = await renderEmailTemplate('roleChanged', language, {
          username: user.username || user.email,
          oldAccessLevel: 'none',
          newAccessLevel: 'project_admin',
          projectName: project.name
        });
        await sendEmail({
          to: user.email,
          subject: language === 'fa' ? 'تعیین به عنوان مدیر پروژه' : 'Assigned as Project Admin',
          html,
          text: `You have been assigned as Project Admin for ${project.name}`
        });
      }
    } catch (notifyErr) {
      console.error('Failed to send assignment email:', notifyErr);
    }

    return res.status(201).json({
      success: true,
      message: 'User assigned as Project Admin successfully',
      data: {
        id: userCheck.rows[0].id,
        username: userCheck.rows[0].username,
        email: userCheck.rows[0].email
      }
    });
  } catch (err) {
    console.error('[assignUserToProject] Server error:', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.removeUserFromProject = async (req, res) => {
  const { projectId, userId } = req.params;

  if (!isSuperAdminUser(req.user)) {
    return res.status(403).json({ success: false, message: 'Only Super Admin can remove Project Admins' });
  }

  try {
    const membershipCheck = await pool.query(`
      SELECT pm.id, pm.user_id, pm.project_id,
             u.username, u.email,
             p.name as project_name
      FROM project_memberships pm
      JOIN users u ON pm.user_id = u.id
      JOIN projects p ON pm.project_id = p.id
      WHERE pm.user_id = $1 AND pm.project_id = $2
    `, [userId, projectId]);

    if (membershipCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project membership not found' });
    }

    const membership = membershipCheck.rows[0];

    const taskCount = await TaskAssignmentHandler.checkUserTasksInProject(userId, projectId);
    if (taskCount > 0) {
      await TaskAssignmentHandler.unassignTasks(userId, 'project', projectId);
    }

    await pool.query(
      'DELETE FROM project_memberships WHERE user_id = $1 AND project_id = $2',
      [userId, projectId]
    );

    await AuditService.logMembershipRemoval(req, 'project', projectId, userId, 'project_admin');

    // In-app notifications: the removed user + remaining project admins
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notify(userId, {
        type: 'other',
        message: `You were removed as Project Admin of "${membership.project_name}"`,
        messageFa: `شما از مدیریت پروژه «${membership.project_name}» حذف شدید`,
        link: '/projects',
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
      await notificationService.notifyProjectAdmins(projectId, {
        type: 'other',
        message: `${req.user.username} removed ${membership.username} from admins of "${membership.project_name}"`,
        messageFa: `${req.user.username} کاربر ${membership.username} را از مدیران پروژه «${membership.project_name}» حذف کرد`,
        link: `/projects/${projectId}/details`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
      });
    }

    try {
      const user = await User.findByPk(userId);
      if (user && user.email) {
        const language = user.language || 'en';
        const html = await renderEmailTemplate('removedFromProject', language, {
          username: user.username || user.email,
          projectName: membership.project_name
        });
        await sendEmail({
          to: user.email,
          subject: language === 'fa' ? 'حذف از پروژه' : 'Removed from Project',
          html,
          text: `You have been removed as Project Admin from ${membership.project_name}`
        });
      }
    } catch (notifyErr) {
      console.error('Failed to send removal email:', notifyErr);
    }

    const response = {
      success: true,
      message: 'User removed from project successfully',
      data: { id: membership.user_id, username: membership.username, email: membership.email }
    };
    if (taskCount > 0) {
      response.warning = `${taskCount} task(s) were automatically unassigned from this user.`;
    }

    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.listProjectMembers = async (req, res) => {
  const { projectId } = req.params;
  try {
    const result = await pool.query(`
      SELECT pm.id, pm.user_id, pm.role, pm.created_at,
             u.username, u.email, u.employee_id
      FROM project_memberships pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = $1
      ORDER BY pm.created_at DESC
    `, [projectId]);

    res.json({ success: true, message: 'Members fetched successfully', data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// Section Membership Functions
exports.assignUserToSection = async (req, res) => {
  const { sectionId } = req.params;
  const { userId, accessLevel } = req.body;

  if (!isSuperAdminUser(req.user)) {
    const projectCheck = await pool.query(`
      SELECT p.id FROM projects p
      JOIN sections s ON p.id = s.project_id
      JOIN project_memberships pm ON p.id = pm.project_id
      WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
    `, [sectionId, req.user.id]);

    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, message: 'Access denied. Only Super Admin or Project Admin can assign section members' });
    }
  }

  try {
    if (!['read_only', 'read_write'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid access level. Must be read_only or read_write' });
    }

    const [userCheck, sectionCheck, existingCheck] = await Promise.all([
      pool.query('SELECT id FROM users WHERE id = $1', [userId]),
      pool.query('SELECT id FROM sections WHERE id = $1', [sectionId]),
      pool.query('SELECT id FROM section_memberships WHERE user_id = $1 AND section_id = $2', [userId, sectionId])
    ]);

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (sectionCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }
    if (existingCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'User already has access to this section' });
    }

    const newMembership = SectionMembershipModel.createPlain({ user_id: userId, section_id: sectionId, access_level: accessLevel });
    await pool.query(
      'INSERT INTO section_memberships (id, user_id, section_id, access_level, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [newMembership.id, newMembership.user_id, newMembership.section_id, newMembership.access_level, newMembership.created_at, newMembership.updated_at]
    );

    try {
      await addUserToProjectChat(userId, sectionId);
    } catch (chatErr) {
      console.error('[assignUserToSection] Failed to add user to project chat:', chatErr);
    }

    await AuditService.logMembershipAssignment(req, 'section', sectionId, userId, accessLevel);

    // In-app notifications: the new member + the project's admins
    {
      const notificationService = require('../services/notificationService');
      const sectionRes = await pool.query('SELECT name, project_id FROM sections WHERE id = $1', [sectionId]);
      const sectionName = sectionRes.rows[0]?.name || '';
      const sectionProjectId = sectionRes.rows[0]?.project_id || null;
      const levelFa = accessLevel === 'read_write' ? 'خواندن و نوشتن' : 'فقط خواندن';
      await notificationService.notify(userId, {
        type: 'assignment',
        message: `You were given ${accessLevel} access to section "${sectionName}"`,
        messageFa: `دسترسی ${levelFa} به بخش «${sectionName}» به شما داده شد`,
        link: `/sections/${sectionId}/tasks`,
        actorId: req.user.id,
        entityType: 'section',
        entityId: sectionId,
        projectId: sectionProjectId,
      });
      if (sectionProjectId) {
        const memberNameRes = await pool.query('SELECT username FROM users WHERE id = $1', [userId]);
        const memberName = memberNameRes.rows[0]?.username || '';
        const adminIds = (await notificationService.getProjectAdminIds(sectionProjectId))
          .filter(idStr => String(idStr) !== String(userId));
        await notificationService.notifyMany(adminIds, {
          type: 'other',
          message: `${memberName} was added to section "${sectionName}" (${accessLevel})`,
          messageFa: `${memberName} به بخش «${sectionName}» اضافه شد (${levelFa})`,
          link: `/projects/${sectionProjectId}/sections`,
          actorId: req.user.id,
          entityType: 'section',
          entityId: sectionId,
          projectId: sectionProjectId,
        });
      }
    }

    res.status(201).json({ success: true, message: 'User assigned to section successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.removeUserFromSection = async (req, res) => {
  const { sectionId, userId } = req.params;

  if (!isSuperAdminUser(req.user)) {
    const projectCheck = await pool.query(`
      SELECT p.id FROM projects p
      JOIN sections s ON p.id = s.project_id
      JOIN project_memberships pm ON p.id = pm.project_id
      WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
    `, [sectionId, req.user.id]);

    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, message: 'Access denied. Only Super Admin or Project Admin can remove section members' });
    }
  }

  try {
    const membershipCheck = await pool.query(
      'SELECT id FROM section_memberships WHERE user_id = $1 AND section_id = $2',
      [userId, sectionId]
    );
    if (membershipCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Section membership not found' });
    }

    const taskCount = await TaskAssignmentHandler.checkUserTasksInSection(userId, sectionId);
    if (taskCount > 0) {
      await TaskAssignmentHandler.unassignTasks(userId, 'section', sectionId);
    }

    // BUGFIX: Fetch project_id and section name before deleting membership
    const projectRes = await pool.query(
      'SELECT project_id, name FROM sections WHERE id = $1',
      [sectionId]
    );
    const projectId = projectRes.rows[0]?.project_id;
    const sectionName = projectRes.rows[0]?.name || '';

    await pool.query(
      'DELETE FROM section_memberships WHERE user_id = $1 AND section_id = $2',
      [userId, sectionId]
    );

    if (projectId) {
      try {
        await removeUserFromProjectChat(userId, projectId);
      } catch (chatErr) {
        console.error('[removeUserFromSection] Failed to check chat removal:', chatErr);
      }
    }

    try {
      const user = await User.findByPk(userId);
      if (user && user.email) {
        const language = user.language || 'en';
        const html = await renderEmailTemplate('removedFromSection', language, {
          username: user.username || user.email,
          sectionName
        });
        await sendEmail({
          to: user.email,
          subject: language === 'fa' ? 'حذف از بخش' : 'Removed from Section',
          html,
          text: `You have been removed from the section ${sectionName}`
        });
      }
    } catch (notifyErr) {
      console.error('Failed to send removal email:', notifyErr);
    }

    await AuditService.logMembershipRemoval(req, 'section', sectionId, userId, 'section_member');

    // In-app notifications: the removed user + project admins
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notify(userId, {
        type: 'other',
        message: `You were removed from section "${sectionName}"`,
        messageFa: `شما از بخش «${sectionName}» حذف شدید`,
        link: '/projects',
        actorId: req.user.id,
        entityType: 'section',
        entityId: sectionId,
        projectId,
      });
      if (projectId) {
        await notificationService.notifyProjectAdmins(projectId, {
          type: 'other',
          message: `${req.user.username} removed a member from section "${sectionName}"`,
          messageFa: `${req.user.username} یک عضو را از بخش «${sectionName}» حذف کرد`,
          link: `/projects/${projectId}/sections`,
          actorId: req.user.id,
          entityType: 'section',
          entityId: sectionId,
        });
      }
    }

    const response = { success: true, message: 'User removed from section successfully' };
    if (taskCount > 0) {
      response.warning = `${taskCount} task(s) were automatically unassigned from this user.`;
    }
    res.json(response);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.updateSectionMembership = async (req, res) => {
  const { sectionId, userId } = req.params;
  const { accessLevel } = req.body;

  if (!isSuperAdminUser(req.user)) {
    const projectCheck = await pool.query(`
      SELECT p.id FROM projects p
      JOIN sections s ON p.id = s.project_id
      JOIN project_memberships pm ON p.id = pm.project_id
      WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
    `, [sectionId, req.user.id]);

    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, message: 'Access denied. Only Super Admin or Project Admin can update section memberships' });
    }
  }

  try {
    if (!['read_only', 'read_write'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid access level. Must be read_only or read_write' });
    }

    const membershipCheck = await pool.query(
      'SELECT id, access_level FROM section_memberships WHERE user_id = $1 AND section_id = $2',
      [userId, sectionId]
    );
    if (membershipCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Section membership not found' });
    }

    const oldAccessLevel = membershipCheck.rows[0].access_level;

    // BUGFIX: Fetch section name before using it in email
    const sectionNameResult = await pool.query(
      'SELECT name FROM sections WHERE id = $1',
      [sectionId]
    );
    const sectionName = sectionNameResult.rows[0]?.name || '';

    await pool.query(
      'UPDATE section_memberships SET access_level = $1, updated_at = NOW() WHERE user_id = $2 AND section_id = $3',
      [accessLevel, userId, sectionId]
    );

    await AuditService.logMembershipUpdate(req, 'section', sectionId, userId, oldAccessLevel, accessLevel);

    // In-app notification for the affected user
    {
      const notificationService = require('../services/notificationService');
      const levelFa = accessLevel === 'read_write' ? 'خواندن و نوشتن' : 'فقط خواندن';
      const prefProjectId = await notificationService.getSectionProjectId(sectionId);
      await notificationService.notify(userId, {
        type: 'other',
        message: `Your access to section "${sectionName}" changed to ${accessLevel}`,
        messageFa: `دسترسی شما به بخش «${sectionName}» به «${levelFa}» تغییر کرد`,
        link: `/sections/${sectionId}/tasks`,
        actorId: req.user.id,
        entityType: 'section',
        entityId: sectionId,
        projectId: prefProjectId,
      });
    }

    function isMajorChange(oldLevel, newLevel) {
      return (oldLevel === 'admin' && newLevel === 'read_only') || (oldLevel === 'read_only' && newLevel === 'admin');
    }
    if (isMajorChange(oldAccessLevel, accessLevel)) {
      try {
        const user = await User.findByPk(userId);
        if (user && user.email) {
          const language = user.language || 'en';
          const html = await renderEmailTemplate('roleChanged', language, {
            username: user.username || user.email,
            oldAccessLevel,
            newAccessLevel: accessLevel,
            sectionName
          });
          await sendEmail({
            to: user.email,
            subject: language === 'fa' ? 'تغییر نقش' : 'Role Changed',
            html,
            text: `Your role has changed from ${oldAccessLevel} to ${accessLevel}`
          });
        }
      } catch (notifyErr) {
        console.error('Failed to send role change email:', notifyErr);
      }
    }

    res.json({ success: true, message: 'Section membership updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.listSectionMembers = async (req, res) => {
  const { sectionId } = req.params;
  try {
    const result = await pool.query(`
      SELECT sm.id, sm.user_id, sm.access_level, sm.created_at,
             u.username, u.email, u.employee_id
      FROM section_memberships sm
      JOIN users u ON sm.user_id = u.id
      WHERE sm.section_id = $1
      ORDER BY sm.created_at DESC
    `, [sectionId]);

    res.json({ success: true, message: 'Members fetched successfully', data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.bulkAssignUsersToSection = async (req, res) => {
  const { sectionId } = req.params;
  const { users, accessLevel } = req.body;

  if (!isSuperAdminUser(req.user)) {
    const projectCheck = await pool.query(`
      SELECT p.id FROM projects p
      JOIN sections s ON p.id = s.project_id
      JOIN project_memberships pm ON p.id = pm.project_id
      WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
    `, [sectionId, req.user.id]);

    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ success: false, message: 'Access denied. Only Super Admin or Project Admin can bulk assign section members' });
    }
  }

  try {
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ success: false, message: 'Users array is required and must not be empty' });
    }
    if (!['read_only', 'read_write'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid access level. Must be read_only or read_write' });
    }

    const sectionCheck = await pool.query('SELECT id FROM sections WHERE id = $1', [sectionId]);
    if (sectionCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    const userIds = users.map(u => u.user_id || u);
    const userCheck = await pool.query('SELECT id FROM users WHERE id = ANY($1)', [userIds]);
    if (userCheck.rows.length !== userIds.length) {
      return res.status(404).json({ success: false, message: 'One or more users not found' });
    }

    const existingCheck = await pool.query(
      'SELECT user_id FROM section_memberships WHERE section_id = $1 AND user_id = ANY($2)',
      [sectionId, userIds]
    );
    if (existingCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Some users already have access to this section',
        existingUsers: existingCheck.rows.map(row => row.user_id)
      });
    }

    const values = userIds.map(userId => {
      const membership = SectionMembershipModel.createPlain({ user_id: userId, section_id: sectionId, access_level: accessLevel });
      return [membership.id, membership.user_id, membership.section_id, membership.access_level, membership.created_at, membership.updated_at];
    });

    const placeholders = values.map((_, index) => {
      const offset = index * 6;
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`;
    }).join(', ');

    await pool.query(
      `INSERT INTO section_memberships (id, user_id, section_id, access_level, created_at, updated_at) VALUES ${placeholders}`,
      values.flat()
    );

    for (const userId of userIds) {
      try {
        await addUserToProjectChat(userId, sectionId);
      } catch (err) {
        console.error(`[bulkAssignUsersToSection] Failed to add user ${userId} to chat:`, err);
      }
    }

    res.status(201).json({ success: true, message: `${userIds.length} users assigned to section successfully` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// Project-level Member Access (دسترسی سطح پروژه)
// One row in project_member_access = the user gets that access level on EVERY
// section of the project. Existing sections are backfilled immediately and
// future sections inherit it automatically (see sectionController.createSection).
// ═══════════════════════════════════════════════════════════════════════════

// Materialize (or refresh) section memberships for one user across all
// sections of a project, from their project-level access row.
async function materializeProjectAccess(projectId, userId, accessLevel) {
  const result = await pool.query(`
    INSERT INTO section_memberships (id, user_id, section_id, access_level, created_at, updated_at)
    SELECT gen_random_uuid(), $1, s.id, $2, NOW(), NOW()
    FROM sections s
    WHERE s.project_id = $3
    ON CONFLICT (section_id, user_id)
    DO UPDATE SET access_level = EXCLUDED.access_level, updated_at = NOW()
  `, [userId, accessLevel, projectId]);
  return result.rowCount;
}

exports.listProjectMemberAccess = async (req, res) => {
  const { projectId } = req.params;
  try {
    const result = await pool.query(`
      SELECT pma.id, pma.user_id, pma.access_level, pma.created_at, pma.updated_at,
             u.username, u.email, u.employee_id,
             (SELECT COUNT(*) FROM sections s WHERE s.project_id = pma.project_id) AS section_count
      FROM project_member_access pma
      JOIN users u ON pma.user_id = u.id
      WHERE pma.project_id = $1
      ORDER BY u.username ASC
    `, [projectId]);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('[listProjectMemberAccess] Server error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// Users a project admin can add as project-level members:
// everyone except the super admin, existing project admins and users who
// already have project-level access here.
exports.listEligibleProjectMembers = async (req, res) => {
  const { projectId } = req.params;
  try {
    const result = await pool.query(`
      SELECT u.id, u.username, u.email, u.employee_id
      FROM users u
      WHERE u.username <> $1
        AND u.id NOT IN (SELECT user_id FROM project_memberships WHERE project_id = $2)
        AND u.id NOT IN (SELECT user_id FROM project_member_access WHERE project_id = $2)
      ORDER BY u.username ASC
    `, [SUPER_ADMIN_USERNAME, projectId]);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('[listEligibleProjectMembers] Server error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.assignProjectMemberAccess = async (req, res) => {
  const { projectId } = req.params;
  const { userId, accessLevel } = req.body;

  try {
    if (!['read_only', 'read_write'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid access level. Must be read_only or read_write' });
    }

    const [userCheck, projectCheck, existingCheck] = await Promise.all([
      pool.query('SELECT id, username FROM users WHERE id = $1', [userId]),
      pool.query('SELECT id, name FROM projects WHERE id = $1', [projectId]),
      pool.query('SELECT id FROM project_member_access WHERE user_id = $1 AND project_id = $2', [userId, projectId]),
    ]);

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    if (existingCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'کاربر از قبل دسترسی سطح پروژه دارد' });
    }

    await pool.query(
      'INSERT INTO project_member_access (project_id, user_id, access_level, created_by) VALUES ($1, $2, $3, $4)',
      [projectId, userId, accessLevel, req.user.id]
    );

    // Backfill every existing section of the project
    const backfilled = await materializeProjectAccess(projectId, userId, accessLevel);

    try {
      await addUserToChatByProjectId(userId, projectId, 'project_access_granted');
    } catch (chatErr) {
      console.error('[assignProjectMemberAccess] chat add failed:', chatErr);
    }

    try {
      await AuditService.logMembershipAssignment(req, 'project', projectId, userId, `project_${accessLevel}`);
    } catch (auditErr) {
      console.error('[assignProjectMemberAccess] Audit log failed:', auditErr);
    }

    // Notify the member + the project's admins
    {
      const notificationService = require('../services/notificationService');
      const projectName = projectCheck.rows[0].name;
      const memberName = userCheck.rows[0].username;
      const levelFa = accessLevel === 'read_write' ? 'خواندن و نوشتن' : 'فقط خواندن';
      await notificationService.notify(userId, {
        type: 'assignment',
        message: `You were given ${accessLevel} access to ALL sections of project "${projectName}" (current and future)`,
        messageFa: `دسترسی ${levelFa} به تمام بخش‌های پروژه «${projectName}» (فعلی و آینده) به شما داده شد`,
        link: `/projects/${projectId}/sections`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
      const adminIds = (await notificationService.getProjectAdminIds(projectId))
        .filter(idStr => String(idStr) !== String(userId));
      await notificationService.notifyMany(adminIds, {
        type: 'other',
        message: `${memberName} was given project-wide ${accessLevel} access to "${projectName}"`,
        messageFa: `${memberName} دسترسی ${levelFa} در سطح پروژه «${projectName}» گرفت`,
        link: `/projects/${projectId}/details`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
    }

    res.status(201).json({
      success: true,
      message: 'دسترسی سطح پروژه داده شد',
      data: { userId, accessLevel, backfilledSections: backfilled },
    });
  } catch (err) {
    console.error('[assignProjectMemberAccess] Server error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.updateProjectMemberAccess = async (req, res) => {
  const { projectId, userId } = req.params;
  const { accessLevel } = req.body;

  try {
    if (!['read_only', 'read_write'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'Invalid access level. Must be read_only or read_write' });
    }

    const existing = await pool.query(
      'SELECT id, access_level FROM project_member_access WHERE user_id = $1 AND project_id = $2',
      [userId, projectId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project member access not found' });
    }
    const oldLevel = existing.rows[0].access_level;

    await pool.query(
      'UPDATE project_member_access SET access_level = $1, updated_at = NOW() WHERE user_id = $2 AND project_id = $3',
      [accessLevel, userId, projectId]
    );

    // Propagate to all section memberships of this project
    const updated = await materializeProjectAccess(projectId, userId, accessLevel);

    try {
      await AuditService.logMembershipUpdate(req, 'project', projectId, userId, `project_${oldLevel}`, `project_${accessLevel}`);
    } catch (auditErr) {
      console.error('[updateProjectMemberAccess] Audit log failed:', auditErr);
    }

    {
      const notificationService = require('../services/notificationService');
      const projRes = await pool.query('SELECT name FROM projects WHERE id = $1', [projectId]);
      const projectName = projRes.rows[0]?.name || '';
      const levelFa = accessLevel === 'read_write' ? 'خواندن و نوشتن' : 'فقط خواندن';
      await notificationService.notify(userId, {
        type: 'other',
        message: `Your project-wide access to "${projectName}" changed to ${accessLevel}`,
        messageFa: `دسترسی شما در سطح پروژه «${projectName}» به «${levelFa}» تغییر کرد`,
        link: `/projects/${projectId}/sections`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
    }

    res.json({ success: true, message: 'دسترسی سطح پروژه به‌روزرسانی شد', data: { updatedSections: updated } });
  } catch (err) {
    console.error('[updateProjectMemberAccess] Server error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.removeProjectMemberAccess = async (req, res) => {
  const { projectId, userId } = req.params;

  try {
    const existing = await pool.query(`
      SELECT pma.id, u.username, p.name AS project_name
      FROM project_member_access pma
      JOIN users u ON pma.user_id = u.id
      JOIN projects p ON pma.project_id = p.id
      WHERE pma.user_id = $1 AND pma.project_id = $2
    `, [userId, projectId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project member access not found' });
    }
    const { username, project_name: projectName } = existing.rows[0];

    // Unassign the user's tasks across the whole project before dropping access
    const unassigned = await pool.query(`
      UPDATE tasks SET assigned_to = NULL, updated_at = NOW()
      WHERE assigned_to = $1
        AND section_id IN (SELECT id FROM sections WHERE project_id = $2)
    `, [userId, projectId]);

    await pool.query('DELETE FROM project_member_access WHERE user_id = $1 AND project_id = $2', [userId, projectId]);

    // Drop every materialized section membership in this project
    const removed = await pool.query(`
      DELETE FROM section_memberships sm
      USING sections s
      WHERE sm.section_id = s.id AND s.project_id = $1 AND sm.user_id = $2
    `, [projectId, userId]);

    try {
      await removeUserFromProjectChat(userId, projectId);
    } catch (chatErr) {
      console.error('[removeProjectMemberAccess] chat removal failed:', chatErr);
    }

    try {
      await AuditService.logMembershipRemoval(req, 'project', projectId, userId, 'project_member');
    } catch (auditErr) {
      console.error('[removeProjectMemberAccess] Audit log failed:', auditErr);
    }

    {
      const notificationService = require('../services/notificationService');
      await notificationService.notify(userId, {
        type: 'other',
        message: `Your project-wide access to "${projectName}" was removed`,
        messageFa: `دسترسی شما در سطح پروژه «${projectName}» حذف شد`,
        link: '/projects',
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
        projectId,
      });
      await notificationService.notifyProjectAdmins(projectId, {
        type: 'other',
        message: `${req.user.username} removed ${username}'s project-wide access to "${projectName}"`,
        messageFa: `${req.user.username} دسترسی سطح پروژه ${username} را از «${projectName}» حذف کرد`,
        link: `/projects/${projectId}/details`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: projectId,
      });
    }

    const response = {
      success: true,
      message: 'دسترسی سطح پروژه حذف شد',
      data: { removedSections: removed.rowCount },
    };
    if (unassigned.rowCount > 0) {
      response.warning = `${unassigned.rowCount} task(s) were automatically unassigned from this user.`;
    }
    res.json(response);
  } catch (err) {
    console.error('[removeProjectMemberAccess] Server error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};
