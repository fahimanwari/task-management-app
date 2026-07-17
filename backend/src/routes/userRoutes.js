const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const dashboardController = require('../controllers/dashboardController');
const { authenticateJWT, requireSuperAdmin } = require('../middlewares/authMiddleware');

// Create a new user (Super Admin only)
router.post('/', authenticateJWT, requireSuperAdmin, userController.createUser);

// Dashboard summary endpoint
router.get('/dashboard-summary', dashboardController.getSummary);

// Change password endpoint
router.post('/change-password', authenticateJWT, userController.changePassword);

// Fetch all users (super admin only)
router.get('/all', authenticateJWT, requireSuperAdmin, userController.getAllUsers);

// Edit user (Super Admin only)
router.put('/:id', authenticateJWT, requireSuperAdmin, userController.editUser);

// Delete user (Super Admin only)
router.delete('/:id', authenticateJWT, requireSuperAdmin, userController.deleteUser);

// Check uniqueness of username, email, and employee_id
router.get('/check-unique', userController.checkUnique);

// Super admin reset other user's password
router.post('/:id/reset-password', authenticateJWT, requireSuperAdmin, userController.resetUserPassword);

// Test route for debugging
router.get('/test', (req, res) => res.json({ ok: true, message: 'Test route reached' }));

module.exports = router; 