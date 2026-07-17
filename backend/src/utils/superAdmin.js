require('dotenv').config();

// Single source of truth for the super-admin account.
// Previously the literal 'su-admin' was compared in ~60 places across the
// codebase; renaming the account required touching every file.
const SUPER_ADMIN_USERNAME = process.env.SUPER_ADMIN_USERNAME || 'su-admin';

// Works for JWT payloads (req.user / socket.user) and DB user rows.
function isSuperAdminUser(user) {
  if (!user) return false;
  return user.username === SUPER_ADMIN_USERNAME || user.role === 'super_admin';
}

module.exports = { SUPER_ADMIN_USERNAME, isSuperAdminUser };
