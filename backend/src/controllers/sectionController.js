const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const SectionMembership = require('../models/SectionMembership');
const ProjectMembership = require('../models/ProjectMembership');
const User = require('../models/User');
const Section = require('../models/Section');
const Project = require('../models/Project');
const { Op, QueryTypes } = require('sequelize');
const db = require('../db');
const pool = require('../config/pool');

// Create a new section for a project
exports.createSection = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { name, description, order } = req.body;
    if (!name || name.length < 3 || name.length > 50) {
      return res.status(400).json({ message: 'Section name must be 3-50 characters.' });
    }
    if (description && description.length > 500) {
      return res.status(400).json({ message: 'Description must be 500 characters or less.' });
    }
    // Ensure project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    // Determine order if not provided
    let sectionOrder = order;
    if (sectionOrder === undefined) {
      const maxOrder = await Section.max('order', { where: { project_id: projectId } });
      sectionOrder = (isNaN(maxOrder) ? 0 : maxOrder + 1);
    }
    const section = await Section.create({
      project_id: projectId,
      name,
      description,
      order: sectionOrder,
    });

    // Inherit project-level member access: every user with a row in
    // project_member_access automatically becomes a member of this new
    // section with their project-wide access level (daily sections don't
    // need re-granting).
    let inheritedMembers = [];
    try {
      const inheritRes = await pool.query(`
        INSERT INTO section_memberships (id, user_id, section_id, access_level, created_at, updated_at)
        SELECT gen_random_uuid(), pma.user_id, $1, pma.access_level, NOW(), NOW()
        FROM project_member_access pma
        WHERE pma.project_id = $2
        ON CONFLICT (section_id, user_id) DO NOTHING
        RETURNING user_id
      `, [section.id, projectId]);
      inheritedMembers = inheritRes.rows.map(r => r.user_id);
    } catch (inheritErr) {
      console.error('[createSection] Failed to inherit project-level access:', inheritErr);
    }

    // Notify project admins (actor excluded) + auto-added members so they
    // know the new (e.g. daily) section is ready for them
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notifyProjectAdmins(projectId, {
        type: 'other',
        message: `${req.user.username} created section "${name}" in project "${project.name}"`,
        messageFa: `${req.user.username} بخش «${name}» را در پروژه «${project.name}» ایجاد کرد`,
        link: `/projects/${projectId}/sections`,
        actorId: req.user.id,
        entityType: 'section',
        entityId: section.id,
      }, inheritedMembers);
    }

    res.status(201).json(section);
  } catch (err) {
    console.error('Error in createSection:', err);
    res.status(500).json({ message: 'Error creating section', error: err.message });
  }
};

// Edit section details
exports.editSection = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, order } = req.body;
    const section = await Section.findByPk(id);
    if (!section) {
      return res.status(404).json({ message: 'Section not found.' });
    }
    
    if (name) {
      if (name.length < 3 || name.length > 50) {
        return res.status(400).json({ message: 'Section name must be 3-50 characters.' });
      }
      section.name = name;
    }
    if (description !== undefined) {
      if (description && description.length > 500) {
        return res.status(400).json({ message: 'Description must be 500 characters or less.' });
      }
      section.description = description;
    }
    if (order !== undefined) {
      section.order = order;
    }
    await section.save();

    // Notify project admins (actor excluded)
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notifyProjectAdmins(section.project_id, {
        type: 'other',
        message: `${req.user.username} updated section "${section.name}"`,
        messageFa: `${req.user.username} بخش «${section.name}» را ویرایش کرد`,
        link: `/projects/${section.project_id}/sections`,
        actorId: req.user.id,
        entityType: 'section',
        entityId: section.id,
      });
    }

    res.json({ message: 'Section updated successfully.', section });
  } catch (err) {
    console.error('Error in editSection:', err);
    res.status(500).json({ message: 'Error updating section', error: err.message });
  }
};

// Delete a section by ID
exports.deleteSection = async (req, res) => {
  try {
    const { id } = req.params;
    const section = await Section.findByPk(id);
    if (!section) {
      return res.status(404).json({ message: 'Section not found.' });
    }
    
    // Delete all files associated with this section and its tasks
    const { deleteSectionFiles } = require('../utils/fileCleanup');

    try {
      const deletedFilesCount = await deleteSectionFiles(id, pool);
      console.log(`[SectionController] Deleted ${deletedFilesCount} files for section ${id}`);
    } catch (fileError) {
      console.error('[SectionController] Error deleting section files:', fileError);
      // Continue with section deletion even if file cleanup fails
    }
    
    // Capture details and member list BEFORE destroy (memberships cascade)
    const deletedSection = section.toJSON();
    const memberRes = await pool.query(
      'SELECT user_id FROM section_memberships WHERE section_id = $1', [id]
    ).catch(() => ({ rows: [] }));

    await section.destroy();

    // Notify project admins and the section's members (actor excluded)
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notifyProjectAdmins(deletedSection.project_id, {
        type: 'other',
        message: `${req.user.username} deleted section "${deletedSection.name}"`,
        messageFa: `${req.user.username} بخش «${deletedSection.name}» را حذف کرد`,
        link: `/projects/${deletedSection.project_id}/sections`,
        actorId: req.user.id,
        entityType: 'section',
        entityId: id,
      }, memberRes.rows.map(r => r.user_id));
    }

    res.json({ message: 'Section deleted successfully.' });
  } catch (err) {
    console.error('Error in deleteSection:', err);
    res.status(500).json({ message: 'Error deleting section', error: err.message });
  }
};

// Reorder sections in a project
exports.reorderSections = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { order } = req.body; // order: [{ id, order }, ...]
    if (!Array.isArray(order)) {
      return res.status(400).json({ message: 'Order must be an array.' });
    }
    const updates = [];
    for (const item of order) {
      if (!item.id || typeof item.order !== 'number') continue;
      updates.push(
        Section.update({ order: item.order }, { where: { id: item.id, project_id: projectId } })
      );
    }
    await Promise.all(updates);
    res.json({ message: 'Sections reordered successfully.' });
  } catch (err) {
    console.error('Error in reorderSections:', err);
    res.status(500).json({ message: 'Error reordering sections', error: err.message });
  }
};

// List all sections for a project, ordered by 'order'
exports.getSectionsByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;
    // Allow if user is super admin
    if (isSuperAdminUser(req.user)) {
      const sections = await Section.findAll({
        where: { project_id: projectId },
        order: [['order', 'ASC']],
      });
      return res.json(sections);
    }
    // Allow if user is project admin
    const ProjectMembership = require('../models/ProjectMembership');
    const projectAdmin = await ProjectMembership.findOne({ where: { user_id: userId, project_id: projectId, role: 'project_admin' } });
    if (projectAdmin) {
      const sections = await Section.findAll({
        where: { project_id: projectId },
        order: [['order', 'ASC']],
      });
      return res.json(sections);
    }
    // Allow if user has section membership in this project
    const SectionMembership = require('../models/SectionMembership');
    const userSectionMemberships = await SectionMembership.findAll({ where: { user_id: userId } });
    const userSectionIds = userSectionMemberships.map(m => m.section_id);
    const projectSections = await Section.findAll({ where: { project_id: projectId } });
    const userHasSection = projectSections.some(s => userSectionIds.includes(s.id));
    if (userHasSection) {
      return res.json(projectSections);
    }
    // Otherwise, deny access
    return res.status(403).json({ message: 'Access denied. You do not have access to any section in this project.' });
  } catch (err) {
    console.error('Error in getSectionsByProject:', err);
    res.status(500).json({ message: 'Error fetching sections', error: err.message });
  }
};

// Get details for a single section
exports.getSectionDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;
    const section = await Section.findByPk(id, {
      include: [{
        model: require('../models/Project'),
        as: 'Project',
        attributes: ['id', 'name', 'description']
      }]
    });
    if (!section) {
      return res.status(404).json({ message: 'Section not found.' });
    }
    let access_level = null;
    if (userId) {
      // Check section membership first
      const membership = await SectionMembership.findOne({ where: { user_id: userId, section_id: id } });
      access_level = membership ? membership.access_level : null;
      // If not a section member, check if user is project admin for the section's project
      if (!access_level) {
        const projectAdmin = await ProjectMembership.findOne({ where: { user_id: userId, project_id: section.project_id, role: 'project_admin' } });
        if (projectAdmin) {
          access_level = 'admin';
        }
      }
    }
    
    // Prepare response with project information
    const response = {
      ...section.toJSON(),
      access_level,
      project_name: section.Project ? section.Project.name : null,
      project_description: section.Project ? section.Project.description : null
    };
    
    res.json(response);
  } catch (err) {
    console.error('Error in getSectionDetails:', err);
    res.status(500).json({ message: 'Error fetching section details', error: err.message });
  }
};

exports.getMySections = async (req, res) => {
  try {
    if (isSuperAdminUser(req.user)) {
      // Super Admin: return all sections
      const sections = await Section.findAll();
      return res.json(sections);
    }
    const userId = req.user.id;
    const memberships = await SectionMembership.findAll({ where: { user_id: userId } });
    const sectionIds = memberships.map(m => m.section_id);
    const sections = await Section.findAll({ where: { id: sectionIds } });
    const sectionsWithAccess = sections.map(section => {
      const membership = memberships.find(m => m.section_id === section.id);
      return {
        ...section.toJSON(),
        project_id: section.project_id, // Ensure project_id is always present
        access_level: membership ? membership.access_level : null
      };
    });
    res.json(sectionsWithAccess);
  } catch (err) {
    console.error('[getMySections] ERROR:', err);
    res.status(500).json({ message: 'Error fetching section memberships', error: err.message, stack: err.stack });
  }
}; 

// Defensive utility for parameterized queries (Sequelize style)
function safeQuery(sql, params = {}) {
  if (sql.includes(':') && (!params || Object.keys(params).length === 0)) {
    throw new Error('safeQuery: Parameterized query called without parameters');
  }
  return db.query(sql, { replacements: params, type: QueryTypes.SELECT });
}

exports.getEligibleUsersForSection = async (req, res) => {
  const { sectionId } = req.params;
  const forTask = req.query.for === 'task';
  try {
    // Find section to get projectId
    const section = await Section.findOne({ where: { id: sectionId } });
    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }
    const projectId = section.project_id;
    if (forTask) {
      // Only users with access to the section (super admin, project admins, section members)
      const sectionMemberships = await SectionMembership.findAll({ where: { section_id: sectionId } });
      const sectionUserIds = sectionMemberships.map(m => m.user_id);
      const projectAdmins = await ProjectMembership.findAll({ where: { project_id: projectId, role: 'project_admin' } });
      const projectAdminIds = projectAdmins.map(m => m.user_id);
      let superAdminRows = { rows: [] };
      try {
        const superAdminResult = await safeQuery('SELECT id, username, email FROM users WHERE username = :username', { username: SUPER_ADMIN_USERNAME });
        superAdminRows.rows = superAdminResult;
      } catch (err) {
        superAdminRows = { rows: [] };
      }
      const superAdminIds = superAdminRows.rows.map(u => u.id);
      const allUserIds = Array.from(new Set([...sectionUserIds, ...projectAdminIds, ...superAdminIds]));
      let users = [];
      if (allUserIds.length > 0) {
        users = await User.findAll({
          where: { id: { [Op.in]: allUserIds } },
          attributes: ['id', 'username', 'email', 'employee_id']
        });
      }
      return res.json(users.map(u => ({
        id: u.id,
        username: u.username,
        display_name: u.username,
        email: u.email,
        employee_id: u.employee_id
      })));
    }
    // Check if requester is super admin or project admin
    const isSuperAdmin = isSuperAdminUser(req.user);
    let isProjectAdmin = false;
    if (!isSuperAdmin) {
      const projectAdmin = await ProjectMembership.findOne({
        where: { user_id: req.user.id, project_id: projectId, role: 'project_admin' }
      });
      isProjectAdmin = !!projectAdmin;
    }
    let users = [];
    if (isSuperAdmin || isProjectAdmin) {
      // Get all project admins for this project
      const projectAdmins = await ProjectMembership.findAll({ where: { project_id: projectId, role: 'project_admin' } });
      const projectAdminIds = projectAdmins.map(m => m.user_id);
      // Return all users except super admin and project admins
      users = await User.findAll({
        where: {
          username: { [Op.ne]: SUPER_ADMIN_USERNAME },
          id: { [Op.notIn]: projectAdminIds }
        },
        attributes: ['id', 'username', 'email', 'employee_id']
      });
    } else {
      // Section members
      const sectionMemberships = await SectionMembership.findAll({ where: { section_id: sectionId } });
      const sectionUserIds = sectionMemberships.map(m => m.user_id);
      // Project admin(s)
      const projectAdmins = await ProjectMembership.findAll({ where: { project_id: projectId, role: 'project_admin' } });
      const projectAdminIds = projectAdmins.map(m => m.user_id);
      // Super admin
      let superAdminRows = { rows: [] };
      try {
        const superAdminResult = await safeQuery('SELECT id, username, email FROM users WHERE username = :username', { username: SUPER_ADMIN_USERNAME });
        superAdminRows.rows = superAdminResult;
      } catch (err) {
        superAdminRows = { rows: [] };
      }
      const superAdminIds = superAdminRows.rows.map(u => u.id);
      // Combine and deduplicate
      const allUserIds = Array.from(new Set([...sectionUserIds, ...projectAdminIds, ...superAdminIds]));
      if (Array.isArray(allUserIds) && allUserIds.length > 0) {
        try {
          users = await User.findAll({
            where: { id: { [Op.in]: allUserIds } },
            attributes: ['id', 'username', 'email', 'employee_id']
          });
        } catch (err) {
          users = [];
        }
      } else {
        users = [];
      }
    }
    res.json(users.map(u => ({
      id: u.id,
      username: u.username,
      display_name: u.username,
      email: u.email,
      employee_id: u.employee_id
    })));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching eligible users', error: err.message });
  }
}; 