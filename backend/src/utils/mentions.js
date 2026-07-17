const pool = require('../config/pool');

/**
 * Extract @username mentions from free text and resolve them to user rows.
 * Returns [{ id, username }] for usernames that actually exist — the caller
 * decides whether the mentioned user may see the surrounding context.
 */
async function resolveMentions(text) {
  if (!text) return [];
  const names = [...new Set(
    Array.from(String(text).matchAll(/@([a-zA-Z0-9_.-]+)/g), m => m[1])
  )];
  if (names.length === 0) return [];
  const result = await pool.query(
    'SELECT id, username FROM users WHERE username = ANY($1)',
    [names]
  );
  return result.rows;
}

// Does the user have any access to the project (super admin, project admin,
// or section member)? Without the super-admin clause, @su-admin mentions
// were silently dropped (no membership rows exist for that account).
const { SUPER_ADMIN_USERNAME } = require('./superAdmin');

async function userCanAccessProject(userId, projectId) {
  const result = await pool.query(
    `SELECT 1 FROM projects p
     WHERE p.id = $1 AND (
       EXISTS (SELECT 1 FROM users u WHERE u.id = $2 AND u.username = $3)
       OR EXISTS (SELECT 1 FROM project_memberships pm
               WHERE pm.project_id = p.id AND pm.user_id = $2 AND pm.role = 'project_admin')
       OR EXISTS (SELECT 1 FROM section_memberships sm
                  JOIN sections s ON sm.section_id = s.id
                  WHERE s.project_id = p.id AND sm.user_id = $2)
     )`,
    [projectId, userId, SUPER_ADMIN_USERNAME]
  );
  return result.rows.length > 0;
}

module.exports = { resolveMentions, userCanAccessProject };
