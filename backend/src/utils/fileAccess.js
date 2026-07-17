const pool = require('../config/pool');
const { isSuperAdminUser } = require('./superAdmin');

/**
 * Shared access check for uploaded files, used by every download endpoint.
 *
 * A file is accessible when the requester:
 *   - is the super admin, or
 *   - uploaded it (chat message author / task attachment uploader), or
 *   - is a project admin or section member of the project the file belongs to.
 *
 * Files that are not referenced by any chat message or task attachment are
 *  only accessible to the super admin (they are orphans pending cleanup).
 *
 * @param {object} user  JWT payload ({ id, username, role })
 * @param {string} filename  basename of the stored file
 * @returns {Promise<{allowed: boolean, status?: number, message?: string}>}
 */
async function checkFileAccess(user, filename) {
  if (!user) {
    return { allowed: false, status: 401, message: 'Authentication required' };
  }
  if (isSuperAdminUser(user)) {
    return { allowed: true };
  }

  // Locate the file's project via chat messages or task attachments
  const fileResult = await pool.query(
    `
    SELECT pc.project_id, pcm.user_id AS owner_id
    FROM project_chat_messages pcm
    JOIN project_chats pc ON pcm.chat_id = pc.id
    WHERE (pcm.file_url LIKE $1 OR pcm.file_url LIKE $2) AND pcm.deleted_at IS NULL
    UNION
    SELECT s.project_id, ta.user_id AS owner_id
    FROM task_attachments ta
    JOIN tasks t ON ta.task_id = t.id
    JOIN sections s ON t.section_id = s.id
    WHERE ta.url LIKE $1 OR ta.url LIKE $2
    `,
    [`%${filename}`, `%projects/%${filename}`]
  );

  if (fileResult.rows.length === 0) {
    return { allowed: false, status: 404, message: 'File not found' };
  }

  const projectIds = [...new Set(fileResult.rows.map(r => r.project_id))];

  // Uploader always has access
  if (fileResult.rows.some(r => r.owner_id === user.id)) {
    return { allowed: true };
  }

  // Project admin or section member of the owning project
  const accessResult = await pool.query(
    `
    SELECT 1 FROM projects p
    WHERE p.id = ANY($1) AND (
      EXISTS (
        SELECT 1 FROM project_memberships pm
        WHERE pm.project_id = p.id AND pm.user_id = $2 AND pm.role = 'project_admin'
      )
      OR EXISTS (
        SELECT 1 FROM section_memberships sm
        JOIN sections s ON sm.section_id = s.id
        WHERE s.project_id = p.id AND sm.user_id = $2
      )
    )
    LIMIT 1
    `,
    [projectIds, user.id]
  );

  if (accessResult.rows.length === 0) {
    return { allowed: false, status: 403, message: 'Access denied to this file' };
  }

  return { allowed: true };
}

module.exports = { checkFileAccess };
