const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const pool = require('../config/pool');

// Helper: run a query using the shared pool
// Usage: const { rows } = await query(sql, params)
const query = (text, params) => pool.query(text, params);

// Middleware: Check if user is Project Admin for specific project
const requireProjectAdmin = (projectIdParam = 'projectId') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }

    const projectId = req.params[projectIdParam] || req.body.projectId;
    if (!projectId) {
      return res.status(400).json({ message: 'Project ID is required' });
    }

    try {
      const result = await query(
        'SELECT id FROM project_memberships WHERE user_id = $1 AND project_id = $2 AND role = $3',
        [req.user.id, projectId, 'project_admin']
      );

      if (result.rows.length === 0) {
        return res.status(403).json({ 
          message: 'Access denied. Only Super Admin or Project Admin can perform this action.' 
        });
      }

      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  };
};

// Middleware: Check if user is Super Admin or Project Admin for specific project
const requireProjectAdminOrSuperAdmin = (projectIdParam = 'projectId') => async (req, res, next) => {
  if (isSuperAdminUser(req.user)) {
    return next();
  }
  const projectId = req.params[projectIdParam] || req.body.projectId;
  if (!projectId) {
    return res.status(400).json({ message: 'Project ID is required' });
  }
  try {
    const result = await query(
      'SELECT id FROM project_memberships WHERE user_id = $1 AND project_id = $2 AND role = $3',
      [req.user.id, projectId, 'project_admin']
    );
    if (result.rows.length === 0) {
      return res.status(403).json({ message: 'Access denied. Only Super Admin or Project Admin can perform this action.' });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Middleware: Check if user is Section Member with specific access level
const requireSectionAccess = (accessLevel = 'read_only', sectionIdParam = 'sectionId') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }
    const sectionId = req.params[sectionIdParam] || req.body.sectionId;
    if (!sectionId) {
      return res.status(400).json({ message: 'Section ID is required' });
    }
    if (sectionId === 'my') {
      console.error('[requireSectionAccess] Invalid sectionId: "my" received. This is not a valid section UUID.');
      return res.status(400).json({ message: 'Invalid section ID: "my". This endpoint requires a real section ID, not "my".' });
    }
    try {
      // Check if user is Project Admin of the project containing this section
      const projectAdminCheck = await query(`
        SELECT pm.id, pm.role, pm.user_id, pm.project_id FROM project_memberships pm
        JOIN sections s ON pm.project_id = s.project_id
        WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
      `, [sectionId, req.user.id]);
      if (projectAdminCheck.rows.length > 0) {
        return next();
      }
      // Check if user is Section Member with required access level
      const sectionMemberCheck = await query(
        'SELECT id, access_level FROM section_memberships WHERE user_id = $1 AND section_id = $2',
        [req.user.id, sectionId]
      );
      if (sectionMemberCheck.rows.length === 0) {
        return res.status(403).json({ 
          message: `Access denied. Requires ${accessLevel} access to this section.` 
        });
      }
      const userLevel = sectionMemberCheck.rows[0].access_level;
      // Allow logic: 'admin' always allowed, 'read_write' allowed for 'read_only', etc.
      if (
        userLevel === 'admin' ||
        (accessLevel === 'read_only' && (userLevel === 'read_only' || userLevel === 'read_write')) ||
        (accessLevel === 'read_write' && userLevel === 'read_write')
      ) {
        return next();
      }
      return res.status(403).json({ 
        message: `Access denied. Requires ${accessLevel} access to this section.` 
      });
    } catch (err) {
      console.error('[requireSectionAccess][Error]', err);
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  };
};

// Middleware: Check if user can manage section operations (Super Admin or Project Admin)
const requireSectionManagement = (sectionIdParam = 'id') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }

    const sectionId = req.params[sectionIdParam];
    if (!sectionId) {
      return res.status(400).json({ message: 'Section ID is required' });
    }

    try {
      // Check if user is Project Admin of the project containing this section
      const projectAdminCheck = await query(`
        SELECT pm.id FROM project_memberships pm
        JOIN sections s ON pm.project_id = s.project_id
        WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
      `, [sectionId, req.user.id]);

      if (projectAdminCheck.rows.length === 0) {
        return res.status(403).json({ 
          message: 'Access denied. Only Super Admin or Project Admin can manage sections.' 
        });
      }

      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  };
};

// Middleware: Check if user can manage section memberships (Super Admin or Project Admin)
const requireSectionMembershipManagement = (sectionIdParam = 'sectionId') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }

    const sectionId = req.params[sectionIdParam] || req.body.sectionId;
    if (!sectionId) {
      return res.status(400).json({ message: 'Section ID is required' });
    }

    try {
      // Check if user is Project Admin of the project containing this section
      const projectAdminCheck = await query(`
        SELECT pm.id FROM project_memberships pm
        JOIN sections s ON pm.project_id = s.project_id
        WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
      `, [sectionId, req.user.id]);

      if (projectAdminCheck.rows.length === 0) {
        return res.status(403).json({ 
          message: 'Access denied. Only Super Admin or Project Admin can manage section memberships.' 
        });
      }

      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  };
};

// Middleware: Check if user has any access to a project (Super Admin, Project Admin, or Section Member)
const requireProjectAccess = (projectIdParam = 'projectId') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }

    const projectId = req.params[projectIdParam] || req.body.projectId;
    if (!projectId) {
      return res.status(400).json({ message: 'Project ID is required' });
    }

    try {
      // Check if user is Project Admin
      const projectAdminCheck = await query(
        'SELECT id FROM project_memberships WHERE user_id = $1 AND project_id = $2 AND role = $3',
        [req.user.id, projectId, 'project_admin']
      );

      if (projectAdminCheck.rows.length > 0) {
        return next();
      }

      // Check if user is Section Member of any section in this project
      const sectionMemberCheck = await query(`
        SELECT sm.id FROM section_memberships sm
        JOIN sections s ON sm.section_id = s.id
        WHERE s.project_id = $1 AND sm.user_id = $2
      `, [projectId, req.user.id]);

      if (sectionMemberCheck.rows.length === 0) {
        return res.status(403).json({ 
          message: 'Access denied. You do not have access to this project.' 
        });
      }

      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  };
};

// Middleware: Check if user has 'read_write' access to a task's section for comments
const requireCommentAccess = (requiredLevel = 'read_write') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }
    const taskId = req.params.id || req.body.taskId;
    if (!taskId) {
      return res.status(400).json({ message: 'شناسه تسک الزامی است.' });
    }
    try {
      // Get section_id for the task
      const result = await query('SELECT section_id FROM tasks WHERE id = $1', [taskId]);
      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'تسک پیدا نشد.' });
      }
      const sectionId = result.rows[0].section_id;
      // Check if user is Project Admin of the project containing this section
      const projectAdminCheck = await query(`
        SELECT pm.id, pm.role, pm.user_id, pm.project_id FROM project_memberships pm
        JOIN sections s ON pm.project_id = s.project_id
        WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
      `, [sectionId, req.user.id]);
      if (projectAdminCheck.rows.length > 0) {
        return next();
      }
      // Check if user is Section Member
      const sectionMemberCheck = await query(
        'SELECT access_level FROM section_memberships WHERE user_id = $1 AND section_id = $2',
        [req.user.id, sectionId]
      );
      if (sectionMemberCheck.rows.length === 0) {
        return res.status(403).json({ message: 'دسترسی کافی به این بخش ندارید.' });
      }
      const userLevel = sectionMemberCheck.rows[0].access_level;
      // For GET requests (viewing comments), allow all section members
      if (req.method === 'GET') {
        return next();
      }
      // For POST/DELETE, require 'read_write' or 'admin'
      if (userLevel === 'admin' || userLevel === 'read_write') {
        return next();
      }
      return res.status(403).json({ message: 'دسترسی کافی برای این عملیات ندارید.' });
    } catch (err) {
      res.status(500).json({ message: 'خطای سرور', error: err.message });
    }
  };
};

// Middleware: Check if user has 'read_write' access to a task's section for attachments
const requireAttachmentAccess = () => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }
    const taskId = req.params.id || req.body.taskId;
    if (!taskId) {
      return res.status(400).json({ message: 'شناسه تسک الزامی است.' });
    }
    try {
      // Get section_id for the task
      const result = await query('SELECT section_id FROM tasks WHERE id = $1', [taskId]);
      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'تسک پیدا نشد.' });
      }
      const sectionId = result.rows[0].section_id;
      // Check if user is Project Admin of the project containing this section
      const projectAdminCheck = await query(`
        SELECT pm.id, pm.role, pm.user_id, pm.project_id FROM project_memberships pm
        JOIN sections s ON pm.project_id = s.project_id
        WHERE s.id = $1 AND pm.user_id = $2 AND pm.role = 'project_admin'
      `, [sectionId, req.user.id]);
      if (projectAdminCheck.rows.length > 0) {
        return next();
      }
      // Check if user is Section Member
      const sectionMemberCheck = await query(
        'SELECT access_level FROM section_memberships WHERE user_id = $1 AND section_id = $2',
        [req.user.id, sectionId]
      );
      if (sectionMemberCheck.rows.length === 0) {
        return res.status(403).json({ message: 'دسترسی کافی به این بخش ندارید.' });
      }
      const userLevel = sectionMemberCheck.rows[0].access_level;
      // For GET requests (viewing attachments), allow all section members
      if (req.method === 'GET') {
        return next();
      }
      // For POST/DELETE, require 'read_write' or 'admin'
      if (userLevel === 'admin' || userLevel === 'read_write') {
        return next();
      }
      return res.status(403).json({ message: 'دسترسی کافی برای این عملیات ندارید.' });
    } catch (err) {
      console.error('[requireAttachmentAccess][Error]', err);
      res.status(500).json({ message: 'خطای سرور', error: err.message });
    }
  };
};

// Middleware: Check if user has access to project (for viewing project details)
const requireProjectViewAccess = (projectIdParam = 'projectId') => {
  return async (req, res, next) => {
    // Super Admin always has access
    if (isSuperAdminUser(req.user)) {
      return next();
    }

    const projectId = req.params[projectIdParam] || req.body.projectId;
    if (!projectId) {
      return res.status(400).json({ message: 'Project ID is required' });
    }

    try {
      // Check if user is Project Admin
      const projectAdminCheck = await query(
        'SELECT id FROM project_memberships WHERE user_id = $1 AND project_id = $2 AND role = $3',
        [req.user.id, projectId, 'project_admin']
      );

      if (projectAdminCheck.rows.length > 0) {
        return next();
      }

      // Check if user is Section Member of any section in this project
      const sectionMemberCheck = await query(`
        SELECT sm.id FROM section_memberships sm
        JOIN sections s ON sm.section_id = s.id
        WHERE s.project_id = $1 AND sm.user_id = $2
      `, [projectId, req.user.id]);

      if (sectionMemberCheck.rows.length > 0) {
        return next();
      }

      return res.status(403).json({ 
        message: 'Access denied. You do not have access to this project.' 
      });

    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message });
    }
  };
};



module.exports = {
  requireProjectAdmin,
  requireSectionAccess,
  requireSectionMembershipManagement,
  requireProjectAccess,
  requireSectionManagement,
  requireCommentAccess,
  requireAttachmentAccess,
  requireProjectAdminOrSuperAdmin,
  requireProjectViewAccess
}; 