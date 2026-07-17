const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const chatController = require('../controllers/chatController');
const { authenticateJWT } = require('../middlewares/authMiddleware');
const { requireProjectViewAccess } = require('../middlewares/accessControlMiddleware');
const pool = require('../config/pool');
const {
  validateFile,
  generateSecureFilename,
  checkStorageQuota,
  MAX_FILE_SIZE
} = require('../utils/fileValidation');
const { checkFileAccess } = require('../utils/fileAccess');
const crypto = require('crypto');

// Define allowed MIME types and extensions for file uploads
const ALLOWED_MIME_TYPES = [
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/x-log',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'application/zip',
  'application/x-rar-compressed',
  'application/x-7z-compressed',
  'application/octet-stream' // For files with unknown MIME type
];

const ALLOWED_EXTENSIONS = [
  '.txt', '.md', '.csv', '.log',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
  '.mp3', '.wav', '.ogg',
  '.mp4', '.webm', '.avi',
  '.zip', '.rar', '.7z'
];

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    
    
    // Create upload directory if it doesn't exist
    if (!fsSync.existsSync(uploadDir)) {
      fsSync.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: async (req, file, cb) => {
    try {
      // Use the improved secure filename generation with username
      const { generateSecureFilename } = require('../utils/fileValidation');
      const secureFilename = await generateSecureFilename(file.originalname, req.user.id);
      
      
      cb(null, secureFilename);
    } catch (error) {
      console.error('[ChatRoutes] Error generating filename:', error);
      // Fallback to simple filename
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 8);
      const extension = path.extname(file.originalname);
      const fallbackFilename = `${req.user.username}_${timestamp}_${random}${extension}`;
      cb(null, fallbackFilename);
    }
  }
});

const fileFilter = (req, file, cb) => {
  try {
    
    // Basic validation without requiring buffer
    if (!file.originalname || !file.mimetype) {
      return cb(new Error('Invalid file object'), false);
    }
    
    // Size validation
    if (file.size > MAX_FILE_SIZE) {
      return cb(new Error(`File size exceeds limit of ${Math.round(MAX_FILE_SIZE / (1024 * 1024))}MB`), false);
    }
    
    // Empty file check
    if (file.size === 0) {
      return cb(new Error('File is empty'), false);
    }
    
    // Type validation
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error(`File type ${file.mimetype} is not allowed`), false);
    }
    
    // Extension validation
    const extension = path.extname(file.originalname).toLowerCase();
    if (file.mimetype === 'application/octet-stream') {
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        return cb(new Error('File extension is not allowed'), false);
      }
    }
    
    cb(null, true);
  } catch (error) {
    console.error('[ChatRoutes] File validation error:', error);
    return cb(error, false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1, // Only one file per request
    fieldSize: 1024 * 1024 // 1MB for text fields
  }
});

// Enhanced error handling middleware for multer
const handleMulterError = (error, req, res, next) => {
  console.error('[ChatRoutes] Multer error:', error);
  
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        console.error('[ChatRoutes] File size limit exceeded');
        return res.status(400).json({ 
          message: `File size exceeds the ${Math.round(MAX_FILE_SIZE / (1024 * 1024))}MB limit.` 
        });
      case 'LIMIT_FILE_COUNT':
        console.error('[ChatRoutes] File count limit exceeded');
        return res.status(400).json({ message: 'Only one file can be uploaded at a time.' });
      case 'LIMIT_FIELD_KEY':
        console.error('[ChatRoutes] Field key limit exceeded');
        return res.status(400).json({ message: 'Field key limit exceeded.' });
      case 'LIMIT_FIELD_VALUE':
        console.error('[ChatRoutes] Field value limit exceeded');
        return res.status(400).json({ message: 'Field value limit exceeded.' });
      case 'LIMIT_FIELD_COUNT':
        console.error('[ChatRoutes] Field count limit exceeded');
        return res.status(400).json({ message: 'Field count limit exceeded.' });
      case 'LIMIT_UNEXPECTED_FILE':
        console.error('[ChatRoutes] Unexpected file field');
        return res.status(400).json({ message: 'Unexpected file field.' });
      default:
        console.error('[ChatRoutes] Unknown multer error:', error.code);
        return res.status(400).json({ message: 'File upload error occurred.' });
    }
  }
  
  // Handle file validation errors
  if (error.message && error.message.includes('File type')) {
    console.error('[ChatRoutes] File validation error:', error.message);
    return res.status(400).json({ message: error.message });
  }
  
  // Handle storage quota errors
  if (error.message && error.message.includes('quota')) {
    console.error('[ChatRoutes] Storage quota error:', error.message);
    return res.status(413).json({ message: error.message });
  }
  
  console.error('[ChatRoutes] Unknown multer error:', error);
  return res.status(500).json({ message: 'File upload error occurred.' });
};

// ─── Shared file-download helper ────────────────────────────────────────────
async function handleFileDownload(req, res, rawUrl, rawFilename) {
  if (!rawUrl) {
    return res.status(400).json({ message: 'File URL is required' });
  }

  // Decode URL (handles multiple levels of encoding)
  let decodedUrl = rawUrl;
  let prev = '';
  while (decodedUrl !== prev) {
    prev = decodedUrl;
    decodedUrl = decodeURIComponent(decodedUrl);
  }
  const decodedFilename = rawFilename ? decodeURIComponent(rawFilename) : 'download';

  const filenameFromUrl = path.basename(decodedUrl);
  const uploadsDir = path.join(__dirname, '../../uploads');
  const fileOrganization = require('../utils/fileOrganization');
  const filePath = fileOrganization.resolveFilePathFromUrl(decodedUrl) || path.join(uploadsDir, filenameFromUrl);

  try {
    await fs.access(filePath);
  } catch {
    return res.status(404).json({ message: 'File not found' });
  }

  const user = req.user;
  if (!user) return res.status(401).json({ message: 'Authentication required' });

  const safeFilename = decodedFilename.replace(/[<>:"/\\|?*]/g, '_');
  const sendHeaders = () => {
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(safeFilename)}`);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  };

  // Shared check: uploader, project members, or super admin (covers chat
  // files and task attachments — see utils/fileAccess.js)
  try {
    const access = await checkFileAccess(user, path.basename(decodedUrl));
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
    }
    sendHeaders();
    fsSync.createReadStream(filePath).pipe(res);
  } catch (error) {
    console.error('[DOWNLOAD] DB error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// Download file endpoint (GET)
router.get('/download-file', authenticateJWT, async (req, res) => {
  try {
    await handleFileDownload(req, res, req.query.url, req.query.filename);
  } catch (error) {
    console.error('[DOWNLOAD] Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Download file endpoint (POST fallback)
router.post('/download-file', authenticateJWT, async (req, res) => {
  try {
    await handleFileDownload(req, res, req.body.url, req.body.filename);
  } catch (error) {
    console.error('[DOWNLOAD-POST] Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.use(authenticateJWT);

// Chat access - require project access
router.get('/projects/:projectId/chat/access', requireProjectViewAccess('projectId'), chatController.getChatAccess);

// User's project chats
router.get('/chat/projects', chatController.getUserProjectChats);

// Messages - require project access for viewing and sending
router.get('/projects/:projectId/chat/messages', requireProjectViewAccess('projectId'), chatController.getMessages);
router.post('/projects/:projectId/chat/messages', requireProjectViewAccess('projectId'), upload.single('file'), handleMulterError, chatController.sendMessage);
router.patch('/projects/:projectId/chat/messages/:id', requireProjectViewAccess('projectId'), chatController.editMessage);
router.delete('/projects/:projectId/chat/messages/:id', requireProjectViewAccess('projectId'), chatController.deleteMessage);

// Reactions - require project access
router.post('/projects/:projectId/chat/messages/:id/reactions', requireProjectViewAccess('projectId'), chatController.addReaction);
router.delete('/projects/:projectId/chat/messages/:id/reactions', requireProjectViewAccess('projectId'), chatController.removeReaction);

// Members - require project access
router.get('/projects/:projectId/chat/members', requireProjectViewAccess('projectId'), chatController.getMembers);
router.post('/projects/:projectId/chat/members', requireProjectViewAccess('projectId'), chatController.addMember);
router.delete('/projects/:projectId/chat/members/:userId', requireProjectViewAccess('projectId'), chatController.removeMember);

// Pins - require project access
router.get('/projects/:projectId/chat/pins', requireProjectViewAccess('projectId'), chatController.getPins);
router.post('/projects/:projectId/chat/messages/:id/pin', requireProjectViewAccess('projectId'), chatController.pinMessage);
router.delete('/projects/:projectId/chat/messages/:id/pin', requireProjectViewAccess('projectId'), chatController.unpinMessage);

// Audit logs - require project access
router.get('/projects/:projectId/chat/audit', requireProjectViewAccess('projectId'), chatController.getAuditLog);

module.exports = router; 