const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { authenticateJWT, requireSuperAdmin } = require('../middlewares/authMiddleware');
const { requireProjectAdminOrSuperAdmin, requireProjectViewAccess } = require('../middlewares/accessControlMiddleware');
const ProjectMembership = require('../models/ProjectMembership');

// Get all projects (Super Admin only)
router.get('/', authenticateJWT, requireSuperAdmin, projectController.getAllProjects);

// Create a new project (Super Admin only)
router.post('/', authenticateJWT, requireSuperAdmin, projectController.createProject);

// Edit a project (Super Admin or Project Admin)
router.put('/:id', authenticateJWT, requireProjectAdminOrSuperAdmin('id'), projectController.editProject);

// Delete a project (Super Admin only)
router.delete('/:id', authenticateJWT, requireSuperAdmin, projectController.deleteProject);

// Archive a project (Super Admin or Project Admin)
router.patch('/:id/archive', authenticateJWT, requireProjectAdminOrSuperAdmin('id'), projectController.archiveProject);

// Get projects assigned to the current user (Super Admin gets all)
router.get('/my', authenticateJWT, projectController.getMyProjects);

// Get project details (Super Admin, Project Admin, or Section Members)
router.get('/:id', authenticateJWT, requireProjectViewAccess('id'), projectController.getProjectById);

// TODO: Add more project-related routes (edit, delete, etc.)

module.exports = router;
