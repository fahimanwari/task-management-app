const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const jwt = require('jsonwebtoken');

// BUGFIX: JWT_SECRET must be set — fail fast on startup if missing
if (!process.env.JWT_SECRET) {
  throw new Error('[authMiddleware] JWT_SECRET environment variable is required but not set. Refusing to start.');
}
const JWT_SECRET = process.env.JWT_SECRET;

// Middleware: JWT authentication
function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'توکن معتبر ارسال نشده است.' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'توکن نامعتبر است.' });
  }
}

// Middleware: Only Super Admin
function requireSuperAdmin(req, res, next) {
  if (isSuperAdminUser(req.user)) {
    return next();
  }
  
  return res.status(403).json({ message: 'دسترسی فقط برای Super Admin مجاز است.' });
}

module.exports = { authenticateJWT, requireSuperAdmin }; 