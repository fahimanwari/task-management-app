const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const pool = require('../config/pool');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { renderEmailTemplate, sendEmail } = require('../utils/email');
const { v4: uuidv4 } = require('uuid');

// BUGFIX: JWT_SECRET must be set — fail fast on startup if missing
if (!process.env.JWT_SECRET) {
  throw new Error('[auth controller] JWT_SECRET environment variable is required but not set. Refusing to start.');
}
const JWT_SECRET = process.env.JWT_SECRET;

// Helper to set refresh token cookie
// COOKIE_SECURE overrides the NODE_ENV heuristic: a production Docker server
// reached over plain HTTP (no TLS yet) must NOT mark the cookie Secure, or
// browsers will drop it and token refresh silently breaks after 24h.
function setRefreshTokenCookie(res, token, expires) {
  const secure = process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === 'true'
    : process.env.NODE_ENV !== 'development';
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure,
    sameSite: 'Strict',
    expires: expires,
    path: '/'
  });
}

exports.login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }
  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'No account found with this username.' });
    }
    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Incorrect password.' });
    }
    let role = null;
    if (isSuperAdminUser(user)) {
      role = 'super_admin';
    }
    // Generate JWT access token (short-lived)
    const tokenPayload = { id: user.id, username: user.username, role };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '24h' });
    // Generate refresh token (random UUID, not JWT)
    const refreshToken = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    // Store refresh token in DB
    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, refreshToken, expiresAt]
    );
    setRefreshTokenCookie(res, refreshToken, expiresAt);
    res.json({ token, user: { id: user.id, username: user.username, email: user.email, role, avatar: user.avatar || null, first_name: user.first_name || null, last_name: user.last_name || null } });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error. Please try again later.', error: err.message });
  }
};

// Refresh access token endpoint (uses cookie)
exports.refreshToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token is required.' });
  }
  try {
    // Find refresh token in DB
    const result = await pool.query('SELECT * FROM refresh_tokens WHERE token = $1', [refreshToken]);
    if (result.rows.length === 0) {
      return res.status(403).json({ message: 'Invalid refresh token.' });
    }
    const tokenRow = result.rows[0];
    if (new Date(tokenRow.expires_at) < new Date()) {
      await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
      return res.status(403).json({ message: 'Refresh token expired.' });
    }
    // Get user info
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [tokenRow.user_id]);
    if (userResult.rows.length === 0) {
      return res.status(403).json({ message: 'User not found.' });
    }
    const user = userResult.rows[0];
    let role = null;
    if (isSuperAdminUser(user)) {
      role = 'super_admin';
    }
    // Rotate refresh token
    const newRefreshToken = uuidv4();
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await pool.query('UPDATE refresh_tokens SET token = $1, expires_at = $2 WHERE token = $3', [newRefreshToken, newExpiresAt, refreshToken]);
    setRefreshTokenCookie(res, newRefreshToken, newExpiresAt);
    // Issue new access token
    const tokenPayload = { id: user.id, username: user.username, role };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token });
  } catch (err) {
    console.error('Refresh token error:', err.message);
    res.status(500).json({ message: 'Server error. Please try again later.', error: err.message });
  }
};

// Logout endpoint to invalidate refresh token (uses cookie)
exports.logout = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    try {
      await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    } catch (err) {
      // Log but don't block logout
      console.error('Logout error:', err.message);
    }
  }
  res.clearCookie('refreshToken', { path: '/' });
  res.json({ message: 'Logged out successfully.' });
};

// Request password reset
exports.requestPasswordReset = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required.' });
  }
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No account found with this email.' });
    }
    const user = result.rows[0];
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await pool.query(
      'UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE id = $3',
      [token, expires, user.id]
    );
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
    // Determine user language (default to 'en')
    const language = user.language || 'en';
    // Render email template
    const html = await renderEmailTemplate('passwordReset', language, { username: user.username || user.email, resetLink });
    // Send email
    await sendEmail({
      to: user.email,
      subject: language === 'fa' ? 'بازیابی رمز عبور' : 'Password Reset',
      html,
      text: `Reset your password: ${resetLink}`
    });
    res.json({ message: 'Password reset link sent to your email.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error. Please try again later.', error: err.message });
  }
};

// Reset password
exports.resetPassword = async (req, res) => {
  const { email, token, newPassword } = req.body;
  if (!email || !token || !newPassword) {
    return res.status(400).json({ message: 'Email, token, and new password are required.' });
  }
  // Strong password validation
  const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
  if (!strongPassword.test(newPassword)) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    });
  }
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1 AND reset_password_token = $2', [email, token]);
    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired reset token.' });
    }
    const user = result.rows[0];
    if (!user.reset_password_expires || new Date(user.reset_password_expires) < new Date()) {
      return res.status(400).json({ message: 'Reset token has expired.' });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password = $1, reset_password_token = NULL, reset_password_expires = NULL WHERE id = $2',
      [hashedPassword, user.id]
    );
    res.json({ message: 'Password has been reset successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error. Please try again later.', error: err.message });
  }
}; 

// Validate token endpoint
exports.validateToken = (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No valid token provided.' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ 
      valid: true, 
      user: { 
        id: decoded.id, 
        username: decoded.username, 
        role: decoded.role 
      } 
    });
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token.' });
  }
}; 