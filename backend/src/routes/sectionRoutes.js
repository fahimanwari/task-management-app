const express = require('express');
const router = express.Router();
const sectionController = require('../controllers/sectionController');
const { authenticateJWT, requireSuperAdmin } = require('../middlewares/authMiddleware');
const { requireProjectAdmin, requireSectionManagement, requireSectionAccess } = require('../middlewares/accessControlMiddleware');

// Place eligible-users route at the top to avoid shadowing
router.get('/:sectionId/eligible-users', authenticateJWT, sectionController.getEligibleUsersForSection);

// Create a new section for a project (Super Admin or Project Admin)
router.post('/projects/:projectId', authenticateJWT, requireProjectAdmin('projectId'), sectionController.createSection);

// Get all sections for a project (Super Admin, Project Admin, or any section member)
router.get('/projects/:projectId', authenticateJWT, sectionController.getSectionsByProject);

// Edit a section (Super Admin or Project Admin of the project containing this section)
router.put('/:id', authenticateJWT, requireSectionManagement('id'), sectionController.editSection);

// Delete a section (Super Admin or Project Admin of the project containing this section)
router.delete('/:id', authenticateJWT, requireSectionManagement('id'), sectionController.deleteSection);

// Reorder sections in a project (Super Admin or Project Admin)
router.patch('/projects/:projectId/reorder', authenticateJWT, requireProjectAdmin('projectId'), sectionController.reorderSections);

// Get my sections (Authenticated user)
router.get('/my', authenticateJWT, sectionController.getMySections);

// Get details for a single section (any section member can view)
router.get('/:id', authenticateJWT, requireSectionAccess('read_only', 'id'), sectionController.getSectionDetails);

module.exports = router; 