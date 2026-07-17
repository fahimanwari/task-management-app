const express = require('express');
const router = express.Router();
const { profileController, upload } = require('../controllers/profileController');
const { authenticateJWT } = require('../middlewares/authMiddleware');

// Apply authentication middleware to all routes
router.use(authenticateJWT);

// Get current user's profile
router.get('/me', profileController.getProfile);

// Update current user's profile
router.put('/me', profileController.updateProfile);

// Upload avatar
router.post('/me/avatar', upload.single('avatar'), profileController.uploadAvatar);

// Delete avatar
router.delete('/me/avatar', profileController.deleteAvatar);

// In-app notification preferences
router.get('/me/notification-prefs', profileController.getNotificationPrefs);
router.put('/me/notification-prefs', profileController.updateNotificationPrefs);

// Get other user's profile (public info only)
router.get('/:userId', profileController.getUserProfile);

module.exports = router; 