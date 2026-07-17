const express = require('express');
const router = express.Router();
const taskSupportingController = require('../controllers/taskSupportingController');
const { authenticateJWT } = require('../middlewares/authMiddleware');
const { requireCommentAccess, requireAttachmentAccess, requireSectionAccess } = require('../middlewares/accessControlMiddleware');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

// --- Task Comments ---
router.post('/tasks/:id/comments', authenticateJWT, requireCommentAccess('read_write'), taskSupportingController.addComment);
router.get('/tasks/:id/comments', authenticateJWT, requireCommentAccess('read_only'), taskSupportingController.listComments);
router.delete('/tasks/:id/comments/:commentId', authenticateJWT, requireCommentAccess('read_write'), taskSupportingController.deleteComment);

// --- Task Attachments ---
router.post('/tasks/:id/attachments', authenticateJWT, upload.single('file'), requireAttachmentAccess('read_write'), taskSupportingController.addAttachment);
router.get('/tasks/:id/attachments', authenticateJWT, requireAttachmentAccess('read_only'), taskSupportingController.listAttachments);
router.delete('/tasks/:id/attachments/:attachmentId', authenticateJWT, requireAttachmentAccess('read_write'), taskSupportingController.deleteAttachment);

// --- Task Activity Logs ---
router.get('/tasks/:id/activities', authenticateJWT, requireCommentAccess('read_only'), taskSupportingController.listActivities);

module.exports = router; 