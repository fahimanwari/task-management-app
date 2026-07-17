const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const { authenticateJWT, requireSuperAdmin } = require('../middlewares/authMiddleware');

// All audit routes require Super Admin access
router.use(authenticateJWT, requireSuperAdmin);

// Get audit logs for specific resources
router.get('/projects/:projectId/audit-logs', auditController.getProjectAuditLogs);
router.get('/sections/:sectionId/audit-logs', auditController.getSectionAuditLogs);
router.get('/users/:userId/audit-logs', auditController.getUserAuditLogs);

// Get all audit logs with filtering
router.get('/audit-logs', auditController.getAllAuditLogs);
router.get('/audit-logs/stats', auditController.getAuditLogStats);

module.exports = router; 