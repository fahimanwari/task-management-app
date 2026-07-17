const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const pool = require('../config/pool');

exports.getSummary = async (req, res) => {
  try {
    const [usersResult, projectsResult, tasksResult, completedResult] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM users'),
      pool.query('SELECT COUNT(*) FROM projects'),
      pool.query('SELECT COUNT(*) FROM tasks').catch(() => ({ rows: [{ count: 0 }] })),
      pool.query("SELECT COUNT(*) FROM tasks WHERE status = 'done'").catch(() => ({ rows: [{ count: 0 }] })),
    ]);

    let sectionsPerProject = [];
    let tasksPerSection = [];
    try {
      const sectionsResult = await pool.query(`
        SELECT p.id as "projectId", p.name as "projectName", COUNT(s.id) as "sectionCount"
        FROM projects p
        LEFT JOIN sections s ON s.project_id = p.id
        GROUP BY p.id, p.name
      `);
      sectionsPerProject = sectionsResult.rows;
    } catch (e) {
      console.error('[DASHBOARD-SUMMARY] Error getting sections per project:', e.message);
    }
    try {
      const tasksSectionResult = await pool.query(`
        SELECT s.id as "sectionId", s.name as "sectionName", COUNT(t.id) as "taskCount"
        FROM sections s
        LEFT JOIN tasks t ON t.section_id = s.id
        GROUP BY s.id, s.name
      `);
      tasksPerSection = tasksSectionResult.rows;
    } catch (e) {
      console.error('[DASHBOARD-SUMMARY] Error getting tasks per section:', e.message);
    }

    res.json({
      totalUsers: usersResult.rows[0].count,
      totalProjects: projectsResult.rows[0].count,
      totalTasks: tasksResult.rows[0].count,
      completedTasks: completedResult.rows[0].count,
      sectionsPerProject,
      tasksPerSection,
      recentActivity: [],
      notifications: [],
    });
  } catch (err) {
    console.error('[DASHBOARD-SUMMARY] Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getPersonalDashboard = async (req, res) => {
  const user = req.user;
  if (!user) return res.status(401).json({ message: 'Unauthorized' });

  try {
    // Latest notifications for the dashboard widget (best-effort)
    let notifications = [];
    try {
      const notificationService = require('../services/notificationService');
      notifications = await notificationService.getForUser(user.id, { limit: 10 });
    } catch (notifErr) {
      console.error('[DASHBOARD-PERSONAL] Notifications fetch failed:', notifErr.message);
    }

    // ── Super Admin: return everything ──────────────────────────────────────
    if (isSuperAdminUser(user)) {
      const [projectsResult, sectionsResult, tasksResult, profileResult] = await Promise.all([
        pool.query('SELECT * FROM projects ORDER BY created_at DESC'),
        pool.query('SELECT * FROM sections ORDER BY created_at DESC'),
        pool.query('SELECT * FROM tasks ORDER BY created_at DESC'),
        pool.query(
          'SELECT first_name, last_name, department, position, avatar, bio, phone, location FROM users WHERE id = $1',
          [user.id]
        ),
      ]);

      return res.json({
        projects: projectsResult.rows,
        sections: sectionsResult.rows,
        tasks: tasksResult.rows,
        notifications,
        recentActivity: [],
        userRole: 'super_admin',
        welcomeMessage: projectsResult.rows.length === 0
          ? 'سیستم خالی است. برای شروع، پروژه‌های جدید ایجاد کنید.'
          : null,
        userProfile: profileResult.rows[0] || null,
        accessSummary: {
          totalProjects: projectsResult.rows.length,
          adminProjects: projectsResult.rows.length,
          readWriteProjects: 0,
          readOnlyProjects: 0,
          totalSections: sectionsResult.rows.length,
          readWriteSections: 0,
          readOnlySections: 0,
          totalTasks: tasksResult.rows.length,
        },
      });
    }

    // ── Regular user: compute accessible projects via SQL ───────────────────
    // Step 1: get project memberships (Project Admin role)
    const pmResult = await pool.query(
      'SELECT project_id, role FROM project_memberships WHERE user_id = $1',
      [user.id]
    );
    const adminProjectIds = pmResult.rows.map(r => r.project_id);

    // Step 2: get section memberships
    const smResult = await pool.query(
      'SELECT sm.section_id, sm.access_level, s.project_id FROM section_memberships sm JOIN sections s ON sm.section_id = s.id WHERE sm.user_id = $1',
      [user.id]
    );
    const sectionMemberships = smResult.rows; // [{ section_id, access_level, project_id }]
    const sectionIds = sectionMemberships.map(r => r.section_id);

    // Step 3: all project IDs the user can access
    const sectionProjectIds = sectionMemberships.map(r => r.project_id);
    const allProjectIds = [...new Set([...adminProjectIds, ...sectionProjectIds])];

    // Step 4: fetch those projects (single query)
    let projects = [];
    if (allProjectIds.length > 0) {
      const projectsResult = await pool.query(
        'SELECT * FROM projects WHERE id = ANY($1) ORDER BY created_at DESC',
        [allProjectIds]
      );
      projects = projectsResult.rows;
    }

    // Step 5: enrich projects with access level
    const projectsWithAccess = projects.map(project => {
      const isAdmin = adminProjectIds.includes(project.id);
      const projectSections = sectionMemberships.filter(sm => sm.project_id === project.id);

      let userAccessLevel = 'none';
      if (isAdmin) {
        userAccessLevel = 'project_admin';
      } else if (projectSections.some(sm => sm.access_level === 'read_write')) {
        userAccessLevel = 'read_write';
      } else if (projectSections.length > 0) {
        userAccessLevel = 'read_only';
      }

      return {
        ...project,
        userAccessLevel,
        sectionsCount: projectSections.length,
      };
    });

    // Step 6: fetch sections the user has access to
    let sectionsWithAccess = [];
    if (sectionIds.length > 0) {
      const sectionsResult = await pool.query(
        'SELECT * FROM sections WHERE id = ANY($1)',
        [sectionIds]
      );
      sectionsWithAccess = sectionsResult.rows.map(section => {
        const membership = sectionMemberships.find(sm => sm.section_id === section.id);
        return { ...section, userAccessLevel: membership ? membership.access_level : 'none' };
      });
    }

    // Step 7: fetch tasks in accessible sections
    let tasks = [];
    if (sectionIds.length > 0) {
      const tasksResult = await pool.query(
        'SELECT * FROM tasks WHERE section_id = ANY($1) ORDER BY created_at DESC',
        [sectionIds]
      );
      tasks = tasksResult.rows;
    }

    // Step 8: user profile
    const profileResult = await pool.query(
      'SELECT first_name, last_name, department, position, avatar, bio, phone, location FROM users WHERE id = $1',
      [user.id]
    );
    const userProfile = profileResult.rows[0] || null;

    // Step 9: compute role and welcome message
    const adminProjects     = projectsWithAccess.filter(p => p.userAccessLevel === 'project_admin');
    const readWriteProjects = projectsWithAccess.filter(p => p.userAccessLevel === 'read_write');
    const readOnlyProjects  = projectsWithAccess.filter(p => p.userAccessLevel === 'read_only');
    const readWriteSections = sectionsWithAccess.filter(s => s.userAccessLevel === 'read_write');
    const readOnlySections  = sectionsWithAccess.filter(s => s.userAccessLevel === 'read_only');

    let primaryUserRole = 'new_user';
    let welcomeMessage  = '';

    if (adminProjects.length > 0) {
      primaryUserRole = 'project_admin';
      welcomeMessage = `شما مدیر ${adminProjects.length} پروژه هستید`;
      const otherCount = readWriteProjects.length + readOnlyProjects.length;
      if (otherCount > 0) welcomeMessage += ` و دسترسی به ${otherCount} پروژه دیگر دارید`;
    } else if (readWriteSections.length > 0) {
      primaryUserRole = 'read_write';
      welcomeMessage = `شما دسترسی خواندن و نوشتن به ${readWriteSections.length} بخش دارید`;
      if (readOnlySections.length > 0)
        welcomeMessage += ` و دسترسی فقط خواندن به ${readOnlySections.length} بخش دیگر`;
    } else if (readOnlySections.length > 0) {
      primaryUserRole = 'read_only';
      welcomeMessage = `شما دسترسی فقط خواندن به ${readOnlySections.length} بخش دارید`;
    } else {
      primaryUserRole = 'new_user';
      welcomeMessage = 'خوش آمدید! برای شروع کار، لطفاً با مدیر سیستم تماس بگیرید تا به پروژه‌ها دسترسی پیدا کنید.';
    }

    const accessSummary = {
      totalProjects:     projectsWithAccess.length,
      adminProjects:     adminProjects.length,
      readWriteProjects: readWriteProjects.length,
      readOnlyProjects:  readOnlyProjects.length,
      totalSections:     sectionsWithAccess.length,
      readWriteSections: readWriteSections.length,
      readOnlySections:  readOnlySections.length,
      totalTasks:        tasks.length,
    };

    res.json({
      projects: projectsWithAccess,
      sections: sectionsWithAccess,
      tasks,
      notifications,
      recentActivity: [],
      userRole: primaryUserRole,
      welcomeMessage,
      accessSummary,
      userProfile,
      memberships: {
        projectMemberships: pmResult.rows.map(r => ({ projectId: r.project_id, role: r.role })),
        sectionMemberships: sectionMemberships.map(r => ({ sectionId: r.section_id, accessLevel: r.access_level })),
      },
    });

  } catch (err) {
    console.error('[DASHBOARD-PERSONAL] Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ─── Project report for admins ────────────────────────────────────────────
// GET /api/dashboard/projects/:projectId/report?days=30
// Answers, per branch/project: which tasks were given to whom, done or not,
// overall progress, per-section (daily) breakdown, overdue & upcoming work.
exports.getProjectReport = async (req, res) => {
  const { projectId } = req.params;
  const days = parseInt(req.query.days, 10);
  const hasWindow = Number.isFinite(days) && days > 0;

  // All task-level filters share the same time window
  const windowClause = hasWindow ? `AND t.created_at >= NOW() - INTERVAL '1 day' * $2` : '';
  const taskParams = hasWindow ? [projectId, days] : [projectId];

  try {
    const projRes = await pool.query('SELECT id, name, description, created_at FROM projects WHERE id = $1', [projectId]);
    if (projRes.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const [totalsRes, perUserRes, perSectionRes, overdueListRes, upcomingRes] = await Promise.all([
      // Overall counters
      pool.query(`
        SELECT COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE t.status = 'done')::int AS done,
               COUNT(*) FILTER (WHERE t.status <> 'done' AND t.status <> 'todo')::int AS in_progress,
               COUNT(*) FILTER (WHERE t.status = 'todo')::int AS todo,
               COUNT(*) FILTER (WHERE t.due_date < NOW() AND t.status <> 'done')::int AS overdue,
               COUNT(*) FILTER (WHERE t.assigned_to IS NULL)::int AS unassigned
        FROM tasks t
        JOIN sections s ON t.section_id = s.id
        WHERE s.project_id = $1 ${windowClause}
      `, taskParams),

      // Per-assignee breakdown
      pool.query(`
        SELECT u.id AS user_id, u.username, u.employee_id,
               COUNT(t.id)::int AS total,
               COUNT(*) FILTER (WHERE t.status = 'done')::int AS done,
               COUNT(*) FILTER (WHERE t.status <> 'done')::int AS open,
               COUNT(*) FILTER (WHERE t.due_date < NOW() AND t.status <> 'done')::int AS overdue
        FROM tasks t
        JOIN sections s ON t.section_id = s.id
        JOIN users u ON t.assigned_to = u.id
        WHERE s.project_id = $1 ${windowClause}
        GROUP BY u.id, u.username, u.employee_id
        ORDER BY COUNT(t.id) DESC
      `, taskParams),

      // Per-section (daily) breakdown — newest sections first
      pool.query(`
        SELECT s.id, s.name, s.created_at,
               COUNT(t.id)::int AS total,
               COUNT(*) FILTER (WHERE t.status = 'done')::int AS done,
               COUNT(*) FILTER (WHERE t.due_date < NOW() AND t.status <> 'done')::int AS overdue
        FROM sections s
        LEFT JOIN tasks t ON t.section_id = s.id
        WHERE s.project_id = $1
          ${hasWindow ? `AND s.created_at >= NOW() - INTERVAL '1 day' * $2` : ''}
        GROUP BY s.id, s.name, s.created_at
        ORDER BY s.created_at DESC
        LIMIT 60
      `, taskParams),

      // Overdue task list (most urgent first)
      pool.query(`
        SELECT t.id, t.title, t.due_date, t.status, s.name AS section_name, u.username AS assignee
        FROM tasks t
        JOIN sections s ON t.section_id = s.id
        LEFT JOIN users u ON t.assigned_to = u.id
        WHERE s.project_id = $1 AND t.due_date < NOW() AND t.status <> 'done'
        ORDER BY t.due_date ASC
        LIMIT 15
      `, [projectId]),

      // Coming up in the next 48 hours
      pool.query(`
        SELECT t.id, t.title, t.due_date, t.status, s.name AS section_name, u.username AS assignee
        FROM tasks t
        JOIN sections s ON t.section_id = s.id
        LEFT JOIN users u ON t.assigned_to = u.id
        WHERE s.project_id = $1 AND t.status <> 'done'
          AND t.due_date >= NOW() AND t.due_date < NOW() + INTERVAL '48 hours'
        ORDER BY t.due_date ASC
        LIMIT 15
      `, [projectId]),
    ]);

    const totals = totalsRes.rows[0];
    totals.completion_rate = totals.total > 0 ? Math.round((totals.done / totals.total) * 100) : 0;

    res.json({
      project: projRes.rows[0],
      days: hasWindow ? days : null,
      totals,
      perUser: perUserRes.rows.map(r => ({
        ...r,
        completion_rate: r.total > 0 ? Math.round((r.done / r.total) * 100) : 0,
      })),
      perSection: perSectionRes.rows,
      overdueTasks: overdueListRes.rows,
      upcomingTasks: upcomingRes.rows,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[DASHBOARD-PROJECT-REPORT] Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getActivity = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  res.json({ activity: [] });
};

exports.getNotifications = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const notificationService = require('../services/notificationService');
    const [notifications, unreadCount] = await Promise.all([
      notificationService.getForUser(req.user.id, { limit: 50 }),
      notificationService.getUnreadCount(req.user.id),
    ]);
    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('[DASHBOARD-NOTIFICATIONS] Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const notificationService = require('../services/notificationService');
    await notificationService.markAllRead(req.user.id);
    res.json({ success: true });
  } catch (err) {
    console.error('[DASHBOARD-NOTIFICATIONS] read-all error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.markNotificationRead = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const notificationService = require('../services/notificationService');
    await notificationService.markOneRead(req.user.id, req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('[DASHBOARD-NOTIFICATIONS] read-one error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
