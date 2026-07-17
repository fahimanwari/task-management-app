const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateJWT } = require('../middlewares/authMiddleware');
const { requireProjectAdminOrSuperAdmin } = require('../middlewares/accessControlMiddleware');

// GET /api/dashboard/summary
router.get('/summary', authenticateJWT, dashboardController.getSummary);

// GET /api/dashboard/personal
router.get('/personal', authenticateJWT, dashboardController.getPersonalDashboard);

// GET /api/dashboard/projects/:projectId/report — admin report per project/branch
router.get('/projects/:projectId/report', authenticateJWT, requireProjectAdminOrSuperAdmin('projectId'), dashboardController.getProjectReport);

// GET /api/dashboard/activity
router.get('/activity', authenticateJWT, dashboardController.getActivity);

// GET /api/dashboard/notifications
router.get('/notifications', authenticateJWT, dashboardController.getNotifications);

// POST /api/dashboard/notifications/read-all
router.post('/notifications/read-all', authenticateJWT, dashboardController.markAllNotificationsRead);

// POST /api/dashboard/notifications/:id/read
router.post('/notifications/:id/read', authenticateJWT, dashboardController.markNotificationRead);

module.exports = router;