const pool = require('../config/pool');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const fileOrganization = require('../utils/fileOrganization');
require('dotenv').config();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `avatar-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

const profileController = {};

// Get user profile
profileController.getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        id, username, email, first_name, last_name, avatar, 
        department, position, status, bio, phone, location,
        created_at, updated_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'کاربر یافت نشد' });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Error getting profile:', err);
    res.status(500).json({ message: 'خطا در دریافت پروفایل' });
  }
};

// Update user profile
profileController.updateProfile = async (req, res) => {
  try {
    const { first_name, last_name, bio, phone, department, position, location } = req.body;

    if (phone && !/^[\+]?[0-9\s\-\(\)]{10,}$/.test(phone)) {
      return res.status(400).json({ message: 'شماره تلفن نامعتبر است' });
    }

    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (first_name !== undefined) { updateFields.push(`first_name = $${paramCount++}`); values.push(first_name); }
    if (last_name !== undefined)  { updateFields.push(`last_name = $${paramCount++}`);  values.push(last_name); }
    if (bio !== undefined)        { updateFields.push(`bio = $${paramCount++}`);         values.push(bio); }
    if (phone !== undefined)      { updateFields.push(`phone = $${paramCount++}`);       values.push(phone); }
    if (department !== undefined) { updateFields.push(`department = $${paramCount++}`);  values.push(department); }
    if (position !== undefined)   { updateFields.push(`position = $${paramCount++}`);   values.push(position); }
    if (location !== undefined)   { updateFields.push(`location = $${paramCount++}`);   values.push(location); }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'هیچ فیلدی برای به‌روزرسانی ارسال نشده است' });
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(req.user.id);

    const queryText = `
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(queryText, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'کاربر یافت نشد' });
    }

    res.json({ message: 'پروفایل با موفقیت به‌روزرسانی شد', user: result.rows[0] });
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({ message: 'خطا در به‌روزرسانی پروفایل' });
  }
};

// Upload avatar
profileController.uploadAvatar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'فایل انتخاب نشده است' });
  }
  try {
    // getAvatarPath is async; its relativePath is relative to the uploads dir,
    // so the public URL must be prefixed with /uploads/ (static route in app.js)
    const filePathInfo = await fileOrganization.getAvatarPath(req.user.id, req.file.originalname);
    const moved = await fileOrganization.moveFileToOrganizedLocation(req.file.path, filePathInfo.absolutePath);

    let avatarUrl;
    if (moved) {
      avatarUrl = `/uploads/${filePathInfo.relativePath.split(path.sep).join('/')}`;
    } else {
      avatarUrl = `/uploads/avatars/${req.file.filename}`;
      console.warn('[ProfileController] Avatar organization failed, using fallback path');
    }

    // Remove the previous avatar file so daily use doesn't pile up orphans
    try {
      const prev = await pool.query('SELECT avatar FROM users WHERE id = $1', [req.user.id]);
      const prevPath = prev.rows[0]?.avatar;
      if (prevPath && prevPath.startsWith('/uploads/avatars/') && !prevPath.includes('default-avatar')) {
        const fullPrev = path.join(__dirname, '../../', prevPath);
        if (fs.existsSync(fullPrev)) fs.unlinkSync(fullPrev);
      }
    } catch (cleanupErr) {
      console.warn('[ProfileController] Old avatar cleanup failed:', cleanupErr.message);
    }

    const result = await pool.query(
      'UPDATE users SET avatar = $1, updated_at = NOW() WHERE id = $2 RETURNING avatar',
      [avatarUrl, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'کاربر یافت نشد' });
    }

    res.json({ message: 'آواتار با موفقیت آپلود شد', avatar: result.rows[0].avatar });
  } catch (err) {
    console.error('Error uploading avatar:', err);
    res.status(500).json({ message: 'خطا در آپلود آواتار' });
  }
};

// Delete avatar
profileController.deleteAvatar = async (req, res) => {
  try {
    const currentAvatar = await pool.query('SELECT avatar FROM users WHERE id = $1', [req.user.id]);

    if (currentAvatar.rows.length === 0) {
      return res.status(404).json({ message: 'کاربر یافت نشد' });
    }

    const avatarPath = currentAvatar.rows[0].avatar;

    if (avatarPath && avatarPath !== '/uploads/avatars/default-avatar.png') {
      const fullPath = path.join(__dirname, '../../', avatarPath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    await pool.query('UPDATE users SET avatar = NULL, updated_at = NOW() WHERE id = $1', [req.user.id]);

    res.json({ message: 'آواتار با موفقیت حذف شد' });
  } catch (err) {
    console.error('Error deleting avatar:', err);
    res.status(500).json({ message: 'خطا در حذف آواتار' });
  }
};

// Get other user's profile (public info only)
profileController.getUserProfile = async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await pool.query(
      `SELECT 
        id, username, first_name, last_name, avatar, bio, 
        department, position, location, created_at
       FROM users WHERE id = $1 AND status = 'active'`,
      [userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'کاربر یافت نشد' });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Error getting user profile:', err);
    res.status(500).json({ message: 'خطا در دریافت پروفایل کاربر' });
  }
};

// ── In-app notification preferences ─────────────────────────────────────────
const NOTIFICATION_TYPES = ['assignment', 'comment', 'deadline', 'mention', 'other'];

profileController.getNotificationPrefs = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT notification_prefs FROM users WHERE id = $1', [req.user.id]
    );
    const stored = result.rows[0]?.notification_prefs || {};
    // Full map back to the client: missing keys mean enabled
    const prefs = {};
    for (const type of NOTIFICATION_TYPES) prefs[type] = stored[type] !== false;
    res.json({ prefs });
  } catch (err) {
    console.error('Error getting notification prefs:', err);
    res.status(500).json({ message: 'خطا در دریافت تنظیمات اعلان‌ها' });
  }
};

profileController.updateNotificationPrefs = async (req, res) => {
  try {
    const incoming = req.body?.prefs;
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ message: 'prefs object is required' });
    }
    // Only persist known types with boolean values
    const prefs = {};
    for (const type of NOTIFICATION_TYPES) {
      if (typeof incoming[type] === 'boolean') prefs[type] = incoming[type];
    }
    await pool.query(
      'UPDATE users SET notification_prefs = $1 WHERE id = $2',
      [JSON.stringify(prefs), req.user.id]
    );
    res.json({ success: true, prefs });
  } catch (err) {
    console.error('Error updating notification prefs:', err);
    res.status(500).json({ message: 'خطا در ذخیره تنظیمات اعلان‌ها' });
  }
};

module.exports = { profileController, upload };