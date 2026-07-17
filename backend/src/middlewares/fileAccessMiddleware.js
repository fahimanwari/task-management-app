const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const pool = require('../config/pool');
const path = require('path');
const fs = require('fs').promises;

/**
 * Middleware to check file access permissions
 * Users can only access files from projects they have access to
 */
const requireFileAccess = async (req, res, next) => {
  try {
    // Decode the URL multiple times to handle double-encoding
    let decodedPath = req.path;
    let previousPath = '';
    while (decodedPath !== previousPath) {
      previousPath = decodedPath;
      decodedPath = decodeURIComponent(decodedPath);
    }

    const filename = req.params.filename || path.basename(decodedPath);

    // Skip authentication for health checks
    if (req.path === '/health' || req.path === '/api/health') {
      return next();
    }

    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Super admin has access to all files
    if (isSuperAdminUser(user)) {
      return next();
    }

    // Find which project this file belongs to
    const fileResult = await pool.query(`
      SELECT
        pcm.chat_id,
        pc.project_id,
        p.name as project_name,
        pcm.user_id as message_user_id
      FROM project_chat_messages pcm
      JOIN project_chats pc ON pcm.chat_id = pc.id
      JOIN projects p ON pc.project_id = p.id
      WHERE (pcm.file_url LIKE $1 OR pcm.file_url LIKE $2) AND pcm.deleted_at IS NULL
    `, [`%${filename}`, `%projects/%${filename}`]);

    if (fileResult.rows.length === 0) {
      return res.status(404).json({ message: 'File not found' });
    }

    const { project_id: projectId, message_user_id: messageUserId } = fileResult.rows[0];

    // User can access their own files
    if (messageUserId === user.id) {
      return next();
    }

    // Check if user has access to this project
    const accessResult = await pool.query(`
      SELECT 1 FROM projects p
      WHERE p.id = $1 AND (
        EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.project_id = p.id AND pm.user_id = $2 AND pm.role = 'project_admin')
        OR EXISTS (
          SELECT 1 FROM section_memberships sm
          JOIN sections s ON sm.section_id = s.id
          WHERE s.project_id = p.id AND sm.user_id = $2
        )
      )
    `, [projectId, user.id]);

    if (accessResult.rows.length === 0) {
      return res.status(403).json({ message: 'Access denied to this file' });
    }

    next();
  } catch (error) {
    console.error('[FILE_ACCESS] Middleware error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Middleware to log file access for audit purposes
 */
const logFileAccess = (req, res, next) => {
  const originalSend = res.send;
  res.send = function(data) {
    if (res.statusCode === 200 && req.user) {
      const filename = req.params.filename || path.basename(req.path);
      console.log(`[FILE_ACCESS] User ${req.user.username} (${req.user.id}) accessed file: ${filename}`);
    }
    originalSend.call(this, data);
  };
  next();
};

/**
 * Middleware to add security headers for file downloads
 */
const addFileSecurityHeaders = (req, res, next) => {
  res.setHeader('Content-Disposition', 'attachment');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
};

/**
 * Middleware to validate file exists before serving
 */
const validateFileExists = async (req, res, next) => {
  try {
    let decodedPath = req.path;
    let previousPath = '';
    while (decodedPath !== previousPath) {
      previousPath = decodedPath;
      decodedPath = decodeURIComponent(decodedPath);
    }

    const filename = req.params.filename || path.basename(decodedPath);
    const filePath = path.join(__dirname, '../../uploads', filename);

    try {
      await fs.access(filePath);
      next();
    } catch {
      return res.status(404).json({ message: 'File not found' });
    }
  } catch (error) {
    console.error('[FILE_VALIDATION] Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Middleware to rate limit file downloads (in-memory, use Redis in production)
 */
const rateLimitFileDownloads = (req, res, next) => {
  const userKey = req.user ? req.user.id : req.ip;
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxDownloads = 10;

  if (!global.downloadRateLimit) {
    global.downloadRateLimit = new Map();
  }

  const recentDownloads = (global.downloadRateLimit.get(userKey) || [])
    .filter(time => now - time < windowMs);

  if (recentDownloads.length >= maxDownloads) {
    return res.status(429).json({ message: 'Too many file downloads. Please wait before trying again.' });
  }

  recentDownloads.push(now);
  global.downloadRateLimit.set(userKey, recentDownloads);
  next();
};

module.exports = {
  requireFileAccess,
  logFileAccess,
  addFileSecurityHeaders,
  validateFileExists,
  rateLimitFileDownloads
};
