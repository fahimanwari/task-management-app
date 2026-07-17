const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const { Op } = require('sequelize');
const Project = require('../models/Project');
const ProjectMembership = require('../models/ProjectMembership');
const SectionMembership = require('../models/SectionMembership');
const Section = require('../models/Section');
const { renderEmailTemplate, sendEmail } = require('../utils/email');
const User = require('../models/User');
const pool = require('../config/pool');

// Create a new project (Super Admin only)
exports.createProject = async (req, res) => {
  try {
    const { name, description, archived = false, status = 'active' } = req.body;
    // Stricter name validation
    const namePattern = /^[a-zA-Z0-9 _-]{3,50}$/;
    if (!name || !namePattern.test(name)) {
      return res.status(400).json({ message: 'Project name must be 3-50 characters and only contain letters, numbers, spaces, underscores, or hyphens.' });
    }
    // Description length check
    if (description && description.length > 500) {
      return res.status(400).json({ message: 'Description must be 500 characters or less.' });
    }
    // Prevent duplicate project names for the same creator
    const created_by = req.user.id;
    const existing = await Project.findOne({ where: { name, created_by } });
    if (existing) {
      return res.status(409).json({ message: 'A project with this name already exists.' });
    }
    // Create project (archived/status fields supported for future use)
    const project = await Project.create({ name, description, created_by, archived, status });

    // Note: Project folders are now created on-demand by the fileOrganization system
    // when files are actually uploaded, using readable project names instead of UUIDs

    // Activity-log notification for super admins (they see own actions too)
    {
      const notificationService = require('../services/notificationService');
      const superAdminIds = await notificationService.getSuperAdminIds();
      await notificationService.notifyMany(superAdminIds, {
        type: 'other',
        message: `${req.user.username} created project "${name}"`,
        messageFa: `${req.user.username} پروژه «${name}» را ایجاد کرد`,
        link: `/projects/${project.id}/details`,
        actorId: created_by,
        entityType: 'project',
        entityId: project.id,
        projectId: project.id,
      });
    }

    res.status(201).json(project);
  } catch (err) {
    console.error('Error in createProject:', err);
    res.status(500).json({ message: 'Error creating project', error: err.message });
  }
};

// Get all projects with filtering, pagination, and sorting
exports.getAllProjects = async (req, res) => {
  try {
    const { q, page = 1, limit = 10, sortBy = 'created_at', order = 'asc' } = req.query;
    const where = {};
    if (q) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${q}%` } },
        { description: { [Op.iLike]: `%${q}%` } }
      ];
    }
    // Only allow sorting by safe fields
    const allowedSortFields = ['name', 'created_at', 'updated_at', 'status'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';
    const pageNum = Math.max(1, parseInt(page));
    const pageSize = Math.max(1, parseInt(limit));
    const offset = (pageNum - 1) * pageSize;
    // Get total count for pagination
    const total = await Project.count({ where });
    const projects = await Project.findAll({
      where,
      offset,
      limit: pageSize,
      order: [[sortField, sortOrder]]
    });
    res.json({
      projects,
      total,
      page: pageNum,
      pageSize
    });
  } catch (err) {
    console.error('Error in getAllProjects:', err);
    res.status(500).json({ message: 'Error fetching projects', error: err.message });
  }
};

// Edit a project (Super Admin only)
exports.editProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, archived, status } = req.body;
    // Stricter name validation (if provided)
    if (name) {
      const namePattern = /^[a-zA-Z0-9 _-]{3,50}$/;
      if (!namePattern.test(name)) {
        return res.status(400).json({ message: 'Project name must be 3-50 characters and only contain letters, numbers, spaces, underscores, or hyphens.' });
      }
    }
    // Description length check
    if (description && description.length > 500) {
      return res.status(400).json({ message: 'Description must be 500 characters or less.' });
    }
    // Prevent duplicate project names for the same creator (if name is changing)
    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    if (name && name !== project.name) {
      const existing = await Project.findOne({ where: { name, created_by: project.created_by } });
      if (existing) {
        return res.status(409).json({ message: 'A project with this name already exists.' });
      }
    }
    // Update fields
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (archived !== undefined) project.archived = archived;
    if (status) project.status = status;
    await project.save();

    // Notify project admins about project-level changes (actor excluded)
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notifyProjectAdmins(id, {
        type: 'other',
        message: `${req.user.username} updated project "${project.name}"`,
        messageFa: `${req.user.username} پروژه «${project.name}» را ویرایش کرد`,
        link: `/projects/${id}/details`,
        actorId: req.user.id,
        entityType: 'project',
        entityId: id,
      });
    }

    res.json({ message: 'Project updated successfully.', project });
  } catch (err) {
    console.error('Error in editProject:', err);
    res.status(500).json({ message: 'Error updating project', error: err.message });
  }
};

// Delete a project by ID (Super Admin only)
exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    
    // Delete all files associated with this project, its sections, and tasks
    const { deleteProjectFiles } = require('../utils/fileCleanup');

    try {
      const deletedFilesCount = await deleteProjectFiles(id, pool);
      console.log(`[ProjectController] Deleted ${deletedFilesCount} files for project ${id}`);
    } catch (fileError) {
      console.error('[ProjectController] Error deleting project files:', fileError);
      // Continue with project deletion even if file cleanup fails
    }
    
    // Capture recipients BEFORE destroy — memberships are cascade-deleted,
    // so querying afterwards always returned an empty list
    let recipientIds = [];
    try {
      const recipientsRes = await pool.query(`
        SELECT user_id FROM project_memberships WHERE project_id = $1
        UNION
        SELECT sm.user_id FROM section_memberships sm
        JOIN sections s ON sm.section_id = s.id
        WHERE s.project_id = $1
      `, [id]);
      recipientIds = recipientsRes.rows.map(r => r.user_id);
    } catch (recErr) {
      console.error('[ProjectController] Failed to collect deletion recipients:', recErr);
    }

    // Delete the project from database
    await project.destroy();

    // In-app notification for everyone who was in the project + super admins
    // (project no longer exists, so its name goes into the message)
    {
      const notificationService = require('../services/notificationService');
      const superAdminIds = await notificationService.getSuperAdminIds();
      await notificationService.notifyMany([...recipientIds, ...superAdminIds], {
        type: 'other',
        message: `${req.user.username} deleted project "${project.name}"`,
        messageFa: `${req.user.username} پروژه «${project.name}» را حذف کرد`,
        link: '/projects',
        actorId: req.user.id,
        entityType: 'project',
        entityId: id,
        projectId: id,
      });
    }

    // Notify all project members by email
    try {
      const users = await User.findAll({ where: { id: recipientIds } });
      await Promise.all(users.map(async user => {
        if (user.email) {
          const language = user.language || 'en';
          const html = await renderEmailTemplate('projectDeleted', language, {
            username: user.username || user.email,
            projectName: project.name
          });
          await sendEmail({
            to: user.email,
            subject: language === 'fa' ? 'حذف پروژه' : 'Project Deleted',
            html,
            text: `The project ${project.name} has been deleted.`
          });
        }
      }));
    } catch (notifyErr) {
      console.error('Failed to send project deletion emails:', notifyErr);
    }
    
    res.json({ message: 'Project deleted successfully.' });
  } catch (err) {
    console.error('Error in deleteProject:', err);
    res.status(500).json({ message: 'Error deleting project', error: err.message });
  }
};

// Archive a project (Super Admin only)
exports.archiveProject = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    project.archived = true;
    await project.save();
    res.json({ message: 'Project archived successfully.', project });
  } catch (err) {
    console.error('Error in archiveProject:', err);
    res.status(500).json({ message: 'Error archiving project', error: err.message });
  }
};

// Get project details by ID (Super Admin only)
exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;
    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    let role = null;
    if (userId) {
      const membership = await ProjectMembership.findOne({ where: { user_id: userId, project_id: id } });
      role = membership ? membership.role : null;
    }
    res.json({ ...project.toJSON(), role });
  } catch (err) {
    console.error('Error in getProjectById:', err);
    res.status(500).json({ message: 'Error fetching project details', error: err.message });
  }
};

exports.getMyProjects = async (req, res) => {
  try {
    const user = req.user;
    
    if (isSuperAdminUser(user)) {
      // Super Admin: return all projects with proper structure
      const { q, page = 1, limit = 10, sortBy = 'created_at', order = 'asc' } = req.query;
      const where = {};
      if (q) {
        where[Op.or] = [
          { name: { [Op.iLike]: `%${q}%` } },
          { description: { [Op.iLike]: `%${q}%` } }
        ];
      }
      
      // Only allow sorting by safe fields
      const allowedSortFields = ['name', 'created_at', 'updated_at', 'status'];
      const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'desc' ? 'DESC' : 'ASC';
      const pageNum = Math.max(1, parseInt(page));
      const pageSize = Math.max(1, parseInt(limit));
      const offset = (pageNum - 1) * pageSize;
      
      // Get total count for pagination
      const total = await Project.count({ where });
      const projects = await Project.findAll({
        where,
        offset,
        limit: pageSize,
        order: [[sortField, sortOrder]]
      });
      
      // Add role for Super Admin
      const projectsWithRole = projects.map(project => ({
        ...project.toJSON(),
        role: 'super_admin'
      }));
      
      return res.json({
        projects: projectsWithRole,
        total,
        page: pageNum,
        pageSize
      });
    }
    
    // Regular users: return projects they have access to
    // 1. Projects where user is a project member
    const projectMemberships = await ProjectMembership.findAll({ where: { user_id: user.id } });
    const projectIdsFromMemberships = projectMemberships.map(m => m.project_id);
    
    // 2. Projects where user has section access
    const sectionMemberships = await SectionMembership.findAll({ where: { user_id: user.id } });
    const sectionIds = sectionMemberships.map(sm => sm.section_id);
    let sections = [];
    let projectIdsFromSections = [];
    
    if (sectionIds.length) {
      sections = await Section.findAll({ where: { id: sectionIds } });
      projectIdsFromSections = sections.map(s => s.project_id);
    }
    
    // Combine and deduplicate project IDs
    const allProjectIds = Array.from(new Set([...projectIdsFromMemberships, ...projectIdsFromSections]));
    
    if (!allProjectIds.length) {
      return res.json({ projects: [] });
    }
    
    const projects = await Project.findAll({ where: { id: allProjectIds } });
    
    // Map projects to include the user's role
    const projectsWithRole = projects.map(project => {
      const membership = projectMemberships.find(m => m.project_id === project.id);
      let role = membership ? membership.role : null;
      
      if (!role) {
        // Check section memberships for this project
        const sectionMembershipsForProject = sectionMemberships.filter(sm => {
          const section = sections.find(s => s.id === sm.section_id);
          return section && section.project_id === project.id;
        });
        
        if (sectionMembershipsForProject.some(sm => sm.access_level === 'read_write')) {
          role = 'read_write';
        } else if (sectionMembershipsForProject.some(sm => sm.access_level === 'read_only')) {
          role = 'read_only';
        }
      }
      
      return {
        ...project.toJSON(),
        role
      };
    });
    
    res.json({ projects: projectsWithRole });
  } catch (err) {
    console.error('Error in getMyProjects:', err);
    res.status(500).json({ message: 'Error fetching user projects', error: err.message });
  }
}; 