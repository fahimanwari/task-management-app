const express = require('express');
const router = express.Router();
const membershipController = require('../controllers/membershipController');
const { authenticateJWT, requireSuperAdmin } = require('../middlewares/authMiddleware');
const {
  requireProjectAdmin,
  requireSectionMembershipManagement,
  requireProjectAccess,
  requireProjectAdminOrSuperAdmin
} = require('../middlewares/accessControlMiddleware');

// Project Membership Routes (Super Admin only)
router.post('/projects/:projectId/members', authenticateJWT, requireSuperAdmin, membershipController.assignUserToProject);
router.delete('/projects/:projectId/members/:userId', authenticateJWT, requireSuperAdmin, membershipController.removeUserFromProject);
router.get('/projects/:projectId/members', authenticateJWT, requireProjectAccess('projectId'), membershipController.listProjectMembers);

// Project-level Member Access Routes (Super Admin or Project Admin)
// Access granted here applies to ALL sections of the project, current and future.
router.get('/projects/:projectId/member-access', authenticateJWT, requireProjectAdminOrSuperAdmin('projectId'), membershipController.listProjectMemberAccess);
router.get('/projects/:projectId/eligible-members', authenticateJWT, requireProjectAdminOrSuperAdmin('projectId'), membershipController.listEligibleProjectMembers);
router.post('/projects/:projectId/member-access', authenticateJWT, requireProjectAdminOrSuperAdmin('projectId'), membershipController.assignProjectMemberAccess);
router.put('/projects/:projectId/member-access/:userId', authenticateJWT, requireProjectAdminOrSuperAdmin('projectId'), membershipController.updateProjectMemberAccess);
router.delete('/projects/:projectId/member-access/:userId', authenticateJWT, requireProjectAdminOrSuperAdmin('projectId'), membershipController.removeProjectMemberAccess);

// Section Membership Routes (Super Admin or Project Admin)
router.post('/sections/:sectionId/members', authenticateJWT, requireSectionMembershipManagement('sectionId'), membershipController.assignUserToSection);
router.delete('/sections/:sectionId/members/:userId', authenticateJWT, requireSectionMembershipManagement('sectionId'), membershipController.removeUserFromSection);
router.put('/sections/:sectionId/members/:userId', authenticateJWT, requireSectionMembershipManagement('sectionId'), membershipController.updateSectionMembership);
router.get('/sections/:sectionId/members', authenticateJWT, requireSectionMembershipManagement('sectionId'), membershipController.listSectionMembers);
router.post('/sections/:sectionId/members/bulk', authenticateJWT, requireSectionMembershipManagement('sectionId'), membershipController.bulkAssignUsersToSection);

module.exports = router; 