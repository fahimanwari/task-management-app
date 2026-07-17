const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const Task = require('../models/Task');
const Section = require('../models/Section');
const { Op } = require('sequelize');
const pool = require('../config/pool');
require('dotenv').config();
const TaskActivity = require('../models/TaskActivity');
const { validate: isUuid } = require('uuid');
const { renderEmailTemplate, sendEmail } = require('../utils/email');
const User = require('../models/User');

// Get tasks by section with enhanced user information
exports.getTasksBySection = async (req, res) => {
  const { sectionId } = req.params;
  const { status, priority, assigned_to, search } = req.query;
  const userId = req.user.id;

  try {
    // Build where clause for filtering
    let whereConditions = ['t.section_id = $1'];
    let queryParams = [sectionId];
    let paramIndex = 2;

    if (status) {
      whereConditions.push(`t.status = $${paramIndex}`);
      queryParams.push(status);
      paramIndex++;
    }
    if (priority) {
      whereConditions.push(`t.priority = $${paramIndex}`);
      queryParams.push(priority);
      paramIndex++;
    }
    if (assigned_to) {
      whereConditions.push(`t.assigned_to = $${paramIndex}`);
      queryParams.push(assigned_to);
      paramIndex++;
    }
    if (search) {
      whereConditions.push(`(t.title ILIKE $${paramIndex} OR t.description ILIKE $${paramIndex})`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    // Get tasks with enhanced user information (single query with JOINs)
    const tasksQuery = `
      SELECT
        t.id,
        t.title,
        t.description,
        t.status,
        t.priority,
        t.due_date,
        t.created_at,
        t.updated_at,
        t.created_by,
        t.assigned_to,
        -- Creator user info
        creator.username as creator_username,
        creator.first_name as creator_first_name,
        creator.last_name as creator_last_name,
        creator.department as creator_department,
        creator.position as creator_position,
        creator.avatar as creator_avatar,
        creator.email as creator_email,
        -- Assignee user info
        assignee.username as assignee_username,
        assignee.first_name as assignee_first_name,
        assignee.last_name as assignee_last_name,
        assignee.department as assignee_department,
        assignee.position as assignee_position,
        assignee.avatar as assignee_avatar,
        assignee.email as assignee_email
      FROM tasks t
      LEFT JOIN users creator ON t.created_by = creator.id
      LEFT JOIN users assignee ON t.assigned_to = assignee.id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY t.position ASC, t.created_at DESC
    `;

    const [tasksResult, sectionMembershipResult] = await Promise.all([
      pool.query(tasksQuery, queryParams),
      pool.query(
        'SELECT access_level FROM section_memberships WHERE user_id = $1 AND section_id = $2',
        [userId, sectionId]
      )
    ]);

    const user_access_level = sectionMembershipResult.rows.length > 0
      ? sectionMembershipResult.rows[0].access_level
      : null;

    const tasks = tasksResult.rows.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description,
      status: row.status,
      priority: row.priority,
      due_date: row.due_date,
      created_at: row.created_at,
      updated_at: row.updated_at,
      created_by: row.created_by,
      assigned_to: row.assigned_to,
      user_access_level,
      creator: row.created_by ? {
        id: row.created_by,
        username: row.creator_username,
        first_name: row.creator_first_name,
        last_name: row.creator_last_name,
        department: row.creator_department,
        position: row.creator_position,
        avatar: row.creator_avatar,
        email: row.creator_email
      } : null,
      assignee: row.assigned_to ? {
        id: row.assigned_to,
        username: row.assignee_username,
        first_name: row.assignee_first_name,
        last_name: row.assignee_last_name,
        department: row.assignee_department,
        position: row.assignee_position,
        avatar: row.assignee_avatar,
        email: row.assignee_email
      } : null
    }));

    res.json({ success: true, data: tasks, count: tasks.length });
  } catch (err) {
    console.error('Error getting tasks by section:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// Create a new task
exports.createTask = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { title, description, priority, due_date, assigned_to } = req.body;
    const created_by = req.user.id;

    if (!title || title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Task title is required and must be at least 3 characters long'
      });
    }

    const section = await Section.findByPk(sectionId);
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    if (assigned_to) {
      const userResult = await pool.query('SELECT id FROM users WHERE id = $1', [assigned_to]);
      if (userResult.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Assigned user not found' });
      }
    }

    const task = await Task.create({
      section_id: sectionId,
      title: title.trim(),
      description: description?.trim() || null,
      priority: priority || 'medium',
      due_date: due_date || null,
      created_by,
      assigned_to: assigned_to || null,
      status: 'todo'
    });

    // Fetch task with section using Sequelize, then get user data via pool (single query)
    const createdTask = await Task.findByPk(task.id, {
      include: [{ model: Section, as: 'section', attributes: ['id', 'name'] }]
    });

    const taskData = createdTask.toJSON();

    // Get creator and assignee in one query
    const userIds = [taskData.created_by, taskData.assigned_to].filter(Boolean);
    if (userIds.length > 0) {
      const usersResult = await pool.query(
        'SELECT id, username, email FROM users WHERE id = ANY($1)',
        [userIds]
      );
      const usersMap = {};
      usersResult.rows.forEach(u => { usersMap[u.id] = u; });
      taskData.creator = taskData.created_by ? (usersMap[taskData.created_by] || null) : null;
      taskData.assignee = taskData.assigned_to ? (usersMap[taskData.assigned_to] || null) : null;
    }

    await TaskActivity.create({
      task_id: task.id,
      user_id: created_by,
      action: 'created',
      details: `Task "${title}" was created`
    });

    // In-app notifications: assignee gets an assignment, project admins get
    // a project-activity notice (service skips the actor automatically)
    {
      const notificationService = require('../services/notificationService');
      if (assigned_to) {
        await notificationService.notify(assigned_to, {
          type: 'assignment',
          message: `${req.user.username} assigned you the task "${taskData.title}"`,
          messageFa: `${req.user.username} تسک «${taskData.title}» را به شما محول کرد`,
          link: `/sections/${sectionId}/tasks`,
          actorId: created_by,
          entityType: 'task',
          entityId: task.id,
          projectId: section.project_id,
        });
      }
      const adminIds = (await notificationService.getProjectAdminIds(section.project_id))
        .filter(idStr => String(idStr) !== String(assigned_to || ''));
      await notificationService.notifyMany(adminIds, {
        type: 'other',
        message: `${req.user.username} created task "${taskData.title}" in section "${section.name}"`,
        messageFa: `${req.user.username} تسک «${taskData.title}» را در بخش «${section.name}» ایجاد کرد`,
        link: `/sections/${sectionId}/tasks`,
        actorId: created_by,
        entityType: 'task',
        entityId: task.id,
        projectId: section.project_id,
      });
    }

    let emailSent = false;
    let emailError = null;
    if (assigned_to && assigned_to !== created_by) {
      try {
        const emailService = require('../services/emailService');
        await emailService.sendTaskAssignmentEmail(taskData);
        emailSent = true;
      } catch (emailErr) {
        emailError = emailErr.message;
        console.error('[createTask] Email notification failed:', emailErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: taskData,
      emailSent,
      emailError: emailError ? `Email notification failed: ${emailError}` : null
    });

  } catch (error) {
    console.error('[createTask] Error creating task:', error);
    res.status(500).json({ success: false, message: 'Failed to create task', error: error.message });
  }
};

// Get a single task by ID
exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user && req.user.id;

    if (!isUuid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }

    const task = await Task.findByPk(id, {
      include: [{ model: Section, as: 'section', attributes: ['id', 'name'] }]
    });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const taskData = task.toJSON();

    // Get creator and assignee in one query
    const userIds = [taskData.created_by, taskData.assigned_to].filter(Boolean);
    if (userIds.length > 0) {
      const usersResult = await pool.query(
        'SELECT id, username, email FROM users WHERE id = ANY($1)',
        [userIds]
      );
      const usersMap = {};
      usersResult.rows.forEach(u => { usersMap[u.id] = u; });
      taskData.creator = taskData.created_by ? (usersMap[taskData.created_by] || null) : null;
      taskData.assignee = taskData.assigned_to ? (usersMap[taskData.assigned_to] || null) : null;
    }

    let user_access_level = null;
    if (userId && taskData.section && taskData.section.id) {
      const SectionMembership = require('../models/SectionMembership');
      const membership = await SectionMembership.findOne({
        where: { user_id: userId, section_id: taskData.section.id }
      });
      user_access_level = membership ? membership.access_level : null;
    }
    taskData.user_access_level = user_access_level;

    res.json({ success: true, data: taskData });
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch task', error: error.message });
  }
};

// Update a task
exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, due_date, assigned_to } = req.body;

    const task = await Task.findByPk(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (title !== undefined && (!title || title.trim().length < 3)) {
      return res.status(400).json({ success: false, message: 'Task title must be at least 3 characters long' });
    }

    if (assigned_to !== undefined && assigned_to !== null) {
      const userResult = await pool.query('SELECT id FROM users WHERE id = $1', [assigned_to]);
      if (userResult.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Assigned user not found' });
      }
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (status !== undefined) updateData.status = status;
    if (priority !== undefined) updateData.priority = priority;
    if (due_date !== undefined) updateData.due_date = due_date;
    if (assigned_to !== undefined) updateData.assigned_to = assigned_to;

    await task.update(updateData);

    const updatedTask = await Task.findByPk(id, {
      include: [{ model: Section, as: 'section', attributes: ['id', 'name'] }]
    });

    const taskData = updatedTask.toJSON();
    const userIds = [taskData.created_by, taskData.assigned_to].filter(Boolean);
    if (userIds.length > 0) {
      const usersResult = await pool.query(
        'SELECT id, username, email FROM users WHERE id = ANY($1)',
        [userIds]
      );
      const usersMap = {};
      usersResult.rows.forEach(u => { usersMap[u.id] = u; });
      taskData.creator = taskData.created_by ? (usersMap[taskData.created_by] || null) : null;
      taskData.assignee = taskData.assigned_to ? (usersMap[taskData.assigned_to] || null) : null;
    }

    await TaskActivity.create({
      task_id: id,
      user_id: req.user.id,
      action: 'edit',
      details: { oldTask: task.toJSON(), newTask: taskData },
      created_at: new Date()
    });

    // Notify creator, assignee and project admins about the edit (actor excluded)
    {
      const notificationService = require('../services/notificationService');
      const oldTask = task.toJSON();
      if (assigned_to !== undefined && assigned_to && assigned_to !== oldTask.assigned_to) {
        // Assignment changed through the generic update endpoint
        await notificationService.notify(assigned_to, {
          type: 'assignment',
          message: `${req.user.username} assigned you the task "${taskData.title}"`,
          messageFa: `${req.user.username} تسک «${taskData.title}» را به شما محول کرد`,
          link: `/sections/${taskData.section_id}/tasks`,
          actorId: req.user.id,
          entityType: 'task',
          entityId: id,
          projectId: await notificationService.getSectionProjectId(taskData.section_id),
        });
      }
      await notificationService.notifySectionProjectAdmins(taskData.section_id, {
        type: 'other',
        message: `${req.user.username} updated task "${taskData.title}"`,
        messageFa: `${req.user.username} تسک «${taskData.title}» را ویرایش کرد`,
        link: `/sections/${taskData.section_id}/tasks`,
        actorId: req.user.id,
        entityType: 'task',
        entityId: id,
      }, [taskData.created_by, taskData.assigned_to]);
    }

    res.json({ success: true, message: 'Task updated successfully', data: taskData });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ success: false, message: 'Failed to update task', error: error.message });
  }
};

// Delete a task
exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const task = await Task.findByPk(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'وظیفه پیدا نشد.' });
    }

    await TaskActivity.create({
      task_id: id,
      user_id,
      action: 'delete',
      details: JSON.stringify({ task }),
    });

    // Delete all files associated with this task
    try {
      const { deleteTaskFiles } = require('../utils/fileCleanup');
      const deletedFilesCount = await deleteTaskFiles(id, pool);
      console.log(`[TaskController] Deleted ${deletedFilesCount} files for task ${id}`);
    } catch (fileError) {
      console.error('[TaskController] Error deleting task files:', fileError);
      // Continue with task deletion even if file cleanup fails
    }

    // Capture recipients before the row disappears
    const deletedTask = task.toJSON();
    await task.destroy();

    // Notify creator, assignee and project admins (actor excluded)
    {
      const notificationService = require('../services/notificationService');
      await notificationService.notifySectionProjectAdmins(deletedTask.section_id, {
        type: 'other',
        message: `${req.user.username} deleted task "${deletedTask.title}"`,
        messageFa: `${req.user.username} تسک «${deletedTask.title}» را حذف کرد`,
        link: `/sections/${deletedTask.section_id}/tasks`,
        actorId: user_id,
        entityType: 'task',
        entityId: id,
      }, [deletedTask.created_by, deletedTask.assigned_to]);
    }

    res.json({ success: true, message: 'وظیفه حذف شد.' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ success: false, message: 'خطا در حذف وظیفه', error: error.message });
  }
};

// Assign task to user
exports.assignTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { assigned_to } = req.body;

    const task = await Task.findByPk(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (assigned_to) {
      const userResult = await pool.query('SELECT id FROM users WHERE id = $1', [assigned_to]);
      if (userResult.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Assigned user not found' });
      }
    }

    await task.update({ assigned_to });

    const updatedTask = await Task.findByPk(id, {
      include: [{ model: Section, as: 'section', attributes: ['id', 'name'] }]
    });

    const taskData = updatedTask.toJSON();
    const userIds = [taskData.created_by, taskData.assigned_to].filter(Boolean);
    if (userIds.length > 0) {
      const usersResult = await pool.query(
        'SELECT id, username, email FROM users WHERE id = ANY($1)',
        [userIds]
      );
      const usersMap = {};
      usersResult.rows.forEach(u => { usersMap[u.id] = u; });
      taskData.creator = taskData.created_by ? (usersMap[taskData.created_by] || null) : null;
      taskData.assignee = taskData.assigned_to ? (usersMap[taskData.assigned_to] || null) : null;
    }

    await TaskActivity.create({
      task_id: id,
      user_id: req.user.id,
      action: 'assignment_change',
      details: { oldTask: task.toJSON(), newTask: taskData },
      created_at: new Date()
    });

    // In-app notifications: new assignee + project admins (actor excluded)
    {
      const notificationService = require('../services/notificationService');
      if (taskData.assigned_to) {
        await notificationService.notify(taskData.assigned_to, {
          type: 'assignment',
          message: `${req.user.username} assigned you the task "${taskData.title}"`,
          messageFa: `${req.user.username} تسک «${taskData.title}» را به شما محول کرد`,
          link: `/sections/${taskData.section_id}/tasks`,
          actorId: req.user.id,
          entityType: 'task',
          entityId: id,
          projectId: await notificationService.getSectionProjectId(taskData.section_id),
        });
      }
      const assigneeName = taskData.assignee?.username || '';
      const taskProjectId = await notificationService.getSectionProjectId(taskData.section_id);
      const adminIds = (await notificationService.getProjectAdminIds(taskProjectId))
        .filter(idStr => String(idStr) !== String(taskData.assigned_to || ''));
      await notificationService.notifyMany(adminIds, {
        type: 'other',
        message: `${req.user.username} assigned task "${taskData.title}" to ${assigneeName || 'nobody'}`,
        messageFa: assigneeName
          ? `${req.user.username} تسک «${taskData.title}» را به ${assigneeName} محول کرد`
          : `${req.user.username} مسئول تسک «${taskData.title}» را برداشت`,
        link: `/sections/${taskData.section_id}/tasks`,
        actorId: req.user.id,
        entityType: 'task',
        entityId: id,
        projectId: taskProjectId,
      });
    }

    let emailSent = false;
    let emailError = null;
    if (taskData.assigned_to && taskData.assignee && taskData.assignee.email) {
      try {
        const language = taskData.assignee.language || 'en';
        const html = await renderEmailTemplate('taskAssigned', language, {
          username: taskData.assignee.username || taskData.assignee.email,
          taskTitle: taskData.title,
          sectionName: taskData.section?.name || '',
          dueDate: taskData.due_date || ''
        });
        await sendEmail({
          to: taskData.assignee.email,
          subject: language === 'fa' ? 'وظیفه جدید' : 'New Task Assigned',
          html,
          text: `You have been assigned a new task: ${taskData.title}`
        });
        emailSent = true;
      } catch (emailErr) {
        console.error('[assignTask] Email notification failed:', emailErr.message);
        emailError = emailErr.message;
      }
    }

    res.json({
      success: true,
      message: 'Task assigned successfully',
      data: taskData,
      emailSent,
      emailError: emailError ? `Email notification failed: ${emailError}` : null
    });
  } catch (error) {
    console.error('Error assigning task:', error);
    res.status(500).json({ success: false, message: 'Failed to assign task', error: error.message });
  }
};

// Change task status
exports.changeTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['todo', 'in_progress', 'done'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: todo, in_progress, done'
      });
    }

    const task = await Task.findByPk(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    await task.update({ status });

    const updatedTask = await Task.findByPk(id, {
      include: [{ model: Section, as: 'section', attributes: ['id', 'name'] }]
    });

    const taskData = updatedTask.toJSON();
    const userIds = [taskData.created_by, taskData.assigned_to].filter(Boolean);
    if (userIds.length > 0) {
      const usersResult = await pool.query(
        'SELECT id, username, email FROM users WHERE id = ANY($1)',
        [userIds]
      );
      const usersMap = {};
      usersResult.rows.forEach(u => { usersMap[u.id] = u; });
      taskData.creator = taskData.created_by ? (usersMap[taskData.created_by] || null) : null;
      taskData.assignee = taskData.assigned_to ? (usersMap[taskData.assigned_to] || null) : null;
    }

    await TaskActivity.create({
      task_id: id,
      user_id: req.user.id,
      action: 'status_change',
      details: { oldTask: task.toJSON(), newTask: taskData },
      created_at: new Date()
    });

    // Notify creator, assignee and project admins about the status change
    // (actor excluded, duplicates merged by notifyMany)
    {
      const notificationService = require('../services/notificationService');
      const statusFa = { todo: 'در انتظار', in_progress: 'در حال انجام', done: 'انجام شده' }[status] || status;
      await notificationService.notifySectionProjectAdmins(taskData.section_id, {
        type: 'other',
        message: `${req.user.username} changed status of "${taskData.title}" to ${status}`,
        messageFa: `${req.user.username} وضعیت تسک «${taskData.title}» را به «${statusFa}» تغییر داد`,
        link: `/sections/${taskData.section_id}/tasks`,
        actorId: req.user.id,
        entityType: 'task',
        entityId: id,
      }, [taskData.created_by, taskData.assigned_to]);
    }

    res.json({ success: true, message: 'Task status changed successfully', data: taskData });
  } catch (error) {
    console.error('Error changing task status:', error);
    res.status(500).json({ success: false, message: 'Failed to change task status', error: error.message });
  }
};

// Reorder tasks in a section
exports.reorderTasks = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { taskIds } = req.body;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ success: false, message: 'taskIds must be a non-empty array' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < taskIds.length; i++) {
        await client.query(
          'UPDATE tasks SET position = $1, updated_at = NOW() WHERE id = $2 AND section_id = $3',
          [i, taskIds[i], sectionId]
        );
      }
      await client.query('COMMIT');
    } catch (dbErr) {
      await client.query('ROLLBACK');
      throw dbErr;
    } finally {
      client.release();
    }

    res.json({ success: true, message: 'Tasks reordered successfully' });
  } catch (error) {
    console.error('Error reordering tasks:', error);
    res.status(500).json({ success: false, message: 'Failed to reorder tasks', error: error.message });
  }
};

// Get tasks statistics for dashboard
exports.getTaskStats = async (req, res) => {
  try {
    const { sectionId } = req.params;

    const stats = await Task.findAll({
      where: { section_id: sectionId },
      attributes: [
        'status',
        [Task.sequelize.fn('COUNT', Task.sequelize.col('id')), 'count']
      ],
      group: ['status']
    });

    const totalTasks = await Task.count({ where: { section_id: sectionId } });

    const overdueTasks = await Task.count({
      where: {
        section_id: sectionId,
        due_date: { [Op.lt]: new Date() },
        status: { [Op.ne]: 'done' }
      }
    });

    const statsObject = {
      total: totalTasks,
      overdue: overdueTasks,
      byStatus: { todo: 0, in_progress: 0, done: 0 }
    };
    stats.forEach(stat => {
      statsObject.byStatus[stat.status] = parseInt(stat.dataValues.count);
    });

    res.json({ success: true, data: statsObject });
  } catch (error) {
    console.error('Error fetching task stats:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch task statistics', error: error.message });
  }
};

// Get tasks assigned to current user
// BUGFIX: Single JOIN query replaces N+1 pattern. Pool replaces new Client() per request.
exports.getMyTasks = async (req, res) => {
  const userId = req.user.id;
  const isSuperAdmin = isSuperAdminUser(req.user);

  try {
    const query = `
      SELECT
        t.id,
        t.title,
        t.description,
        t.status,
        t.priority,
        t.due_date,
        t.created_at,
        t.updated_at,
        t.created_by,
        t.assigned_to,
        t.position,
        s.id   AS section_id_val,
        s.name AS section_name,
        c.id         AS creator_id,
        c.username   AS creator_username,
        c.email      AS creator_email,
        c.first_name AS creator_first_name,
        c.last_name  AS creator_last_name,
        c.avatar     AS creator_avatar,
        a.id         AS assignee_id,
        a.username   AS assignee_username,
        a.email      AS assignee_email,
        a.first_name AS assignee_first_name,
        a.last_name  AS assignee_last_name,
        a.avatar     AS assignee_avatar
      FROM tasks t
      LEFT JOIN sections s ON t.section_id = s.id
      LEFT JOIN users c    ON t.created_by  = c.id
      LEFT JOIN users a    ON t.assigned_to = a.id
      ${isSuperAdmin ? '' : 'WHERE t.assigned_to = $1'}
      ORDER BY t.created_at DESC
    `;

    const params = isSuperAdmin ? [] : [userId];
    const result = await pool.query(query, params);

    const tasksWithUsers = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description,
      status: row.status,
      priority: row.priority,
      due_date: row.due_date,
      created_at: row.created_at,
      updated_at: row.updated_at,
      created_by: row.created_by,
      assigned_to: row.assigned_to,
      position: row.position,
      section: row.section_id_val ? { id: row.section_id_val, name: row.section_name } : null,
      creator: row.creator_id ? {
        id: row.creator_id,
        username: row.creator_username,
        email: row.creator_email,
        first_name: row.creator_first_name,
        last_name: row.creator_last_name,
        avatar: row.creator_avatar
      } : null,
      assignee: row.assignee_id ? {
        id: row.assignee_id,
        username: row.assignee_username,
        email: row.assignee_email,
        first_name: row.assignee_first_name,
        last_name: row.assignee_last_name,
        avatar: row.assignee_avatar
      } : null
    }));

    res.json({ success: true, tasks: tasksWithUsers, count: tasksWithUsers.length });
  } catch (error) {
    console.error('Error fetching my tasks:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch tasks', error: error.message });
  }
};
