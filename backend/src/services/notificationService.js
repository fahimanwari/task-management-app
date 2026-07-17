const pool = require('../config/pool');

/**
 * In-app notification service — fills the previously stubbed اعلان‌ها system.
 *
 * Uses the pre-existing `notifications` table as-is:
 *   user_id, actor_id, type, message (en), message_fa (fa), link,
 *   entity_type, entity_id, read, created_at
 *
 * notify() persists a notification for a recipient and pushes it live over
 * Socket.IO to the recipient's personal room (`user_<id>`, joined in
 * server.js). Failures are logged but never break the calling request —
 * notifications are best-effort side effects.
 *
 * Rules (mirrors common platforms like Asana/Trello):
 *  - never notify the actor about their own action
 *  - one row per recipient; fan-out via notifyMany
 */
async function notify(recipientId, {
  type = 'other',
  message,
  messageFa = null,
  link = null,
  actorId = null,
  entityType = null,
  entityId = null,
  projectId = null,
}) {
  if (!recipientId || !message) return null;
  try {
    const recipientRes = await pool.query(
      'SELECT username, notification_prefs FROM users WHERE id = $1', [recipientId]
    );
    const recipient = recipientRes.rows[0];
    if (!recipient) return null;

    // Nobody is notified about their own action — EXCEPT the super admin,
    // whose inbox doubles as a complete activity log of the whole system.
    const isSuperAdminRecipient = recipient.username === SUPER_ADMIN_USERNAME;
    if (actorId && String(actorId) === String(recipientId) && !isSuperAdminRecipient) {
      return null;
    }

    // Respect the recipient's per-type preferences (missing key = enabled)
    const prefs = recipient.notification_prefs || {};
    if (prefs[type] === false) return null;

    const result = await pool.query(
      `INSERT INTO notifications (user_id, actor_id, type, message, message_fa, link, entity_type, entity_id, project_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, user_id, actor_id, type, message, message_fa, link, entity_type, entity_id, project_id, read, created_at`,
      [recipientId, actorId, type, message, messageFa, link, entityType, entityId, projectId]
    );
    const notification = result.rows[0];
    if (global.io) {
      global.io.to(`user_${recipientId}`).emit('notification:new', notification);
    }
    return notification;
  } catch (err) {
    console.error('[NotificationService] Failed to create notification:', err.message);
    return null;
  }
}

// Fan out one notification to several recipients (deduplicated, actor excluded)
async function notifyMany(recipientIds, payload) {
  const unique = [...new Set((recipientIds || []).filter(Boolean).map(String))];
  return Promise.all(unique.map(id => notify(id, payload)));
}

async function getForUser(userId, { limit = 50 } = {}) {
  // actor_username + project_name enable grouping in the notifications page
  const result = await pool.query(
    `SELECT n.id, n.actor_id, n.type, n.message, n.message_fa, n.link,
            n.entity_type, n.entity_id, n.project_id, n.read, n.created_at,
            u.username AS actor_username,
            p.name AS project_name
     FROM notifications n
     LEFT JOIN users u ON n.actor_id = u.id
     LEFT JOIN projects p ON n.project_id = p.id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

async function getUnreadCount(userId) {
  const result = await pool.query(
    'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND read = FALSE',
    [userId]
  );
  return result.rows[0].count;
}

async function markAllRead(userId) {
  await pool.query(
    'UPDATE notifications SET read = TRUE WHERE user_id = $1 AND read = FALSE',
    [userId]
  );
}

async function markOneRead(userId, notificationId) {
  await pool.query(
    'UPDATE notifications SET read = TRUE WHERE id = $1 AND user_id = $2',
    [notificationId, userId]
  );
}

// ── Role-aware recipient helpers ────────────────────────────────────────────
// Project admins are notified about all activity inside their project so the
// project state is always visible to the people responsible for it.
// The super admin oversees every project and is included in all project
// fan-outs too (still never notified about their own actions, and they can
// mute categories via notification preferences).

const { SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');

async function getSuperAdminIds() {
  const result = await pool.query(
    'SELECT id FROM users WHERE username = $1',
    [SUPER_ADMIN_USERNAME]
  );
  return result.rows.map(r => r.id);
}

// "Admin-level recipients" of a project: its project admins + the super admin
async function getProjectAdminIds(projectId) {
  if (!projectId) return [];
  const result = await pool.query(
    `SELECT user_id FROM project_memberships
     WHERE project_id = $1 AND role = 'project_admin'
     UNION
     SELECT id AS user_id FROM users WHERE username = $2`,
    [projectId, SUPER_ADMIN_USERNAME]
  );
  return result.rows.map(r => r.user_id);
}

async function getSectionProjectId(sectionId) {
  if (!sectionId) return null;
  const result = await pool.query('SELECT project_id FROM sections WHERE id = $1', [sectionId]);
  return result.rows[0]?.project_id || null;
}

// Notify the admins of a project (actor excluded automatically by notify()).
// extraRecipients lets callers merge creator/assignee into the same fan-out
// so nobody receives the same event twice. projectId is stamped onto the
// payload so the inbox can group by project.
async function notifyProjectAdmins(projectId, payload, extraRecipients = []) {
  const adminIds = await getProjectAdminIds(projectId);
  return notifyMany([...adminIds, ...extraRecipients], { projectId, ...payload });
}

// Same, resolved from a section id
async function notifySectionProjectAdmins(sectionId, payload, extraRecipients = []) {
  const projectId = await getSectionProjectId(sectionId);
  return notifyProjectAdmins(projectId, payload, extraRecipients);
}

// Used by the overdue job to avoid re-notifying the same task every run
async function existsRecent(userId, entityType, entityId, type, hours = 24) {
  const result = await pool.query(
    `SELECT 1 FROM notifications
     WHERE user_id = $1 AND entity_type = $2 AND entity_id = $3 AND type = $4
       AND created_at > NOW() - ($5 || ' hours')::interval
     LIMIT 1`,
    [userId, entityType, entityId, type, String(hours)]
  );
  return result.rows.length > 0;
}

// Housekeeping: read notifications older than 90 days are noise; unread ones
// older than 180 days were never going to be acted on. Runs daily.
async function pruneOld() {
  const result = await pool.query(`
    DELETE FROM notifications
    WHERE (read = TRUE  AND created_at < NOW() - INTERVAL '90 days')
       OR (read = FALSE AND created_at < NOW() - INTERVAL '180 days')
  `);
  if (result.rowCount > 0) {
    console.log(`[NotificationService] Pruned ${result.rowCount} old notifications`);
  }
  return result.rowCount;
}

module.exports = {
  notify, notifyMany, getForUser, getUnreadCount, markAllRead, markOneRead,
  existsRecent, getProjectAdminIds, getSectionProjectId, getSuperAdminIds,
  notifyProjectAdmins, notifySectionProjectAdmins, pruneOld,
};
