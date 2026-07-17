const { Op } = require('sequelize');
const Task = require('../models/Task');
const User = require('../models/User');
const { renderEmailTemplate, sendEmail } = require('../utils/email');
const notificationService = require('../services/notificationService');

// "Due soon" reminders: tasks due within the next 24 hours (not yet overdue).
// One in-app notification per task per 24h; no email (email stays reserved
// for actually-overdue tasks to avoid inbox noise).
async function notifyUpcomingDeadlines() {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const upcomingTasks = await Task.findAll({
    where: {
      due_date: { [Op.gt]: now, [Op.lte]: in24h },
      status: { [Op.ne]: 'done' },
      assigned_to: { [Op.ne]: null },
    },
  });
  for (const task of upcomingTasks) {
    try {
      const alreadyNotified = await notificationService.existsRecent(
        task.assigned_to, 'task', task.id, 'deadline', 24
      );
      if (alreadyNotified) continue;
      await notificationService.notify(task.assigned_to, {
        projectId: await notificationService.getSectionProjectId(task.section_id),
        type: 'deadline',
        message: `Task "${task.title}" is due within 24 hours`,
        messageFa: `کمتر از ۲۴ ساعت تا مهلت تسک «${task.title}» مانده است`,
        link: `/sections/${task.section_id}/tasks`,
        entityType: 'task',
        entityId: task.id,
      });
    } catch (err) {
      console.error('Failed to create upcoming-deadline notification:', err.message);
    }
  }
}

async function notifyOverdueTasks() {
  await notifyUpcomingDeadlines().catch(err =>
    console.error('Upcoming-deadline pass failed:', err.message));

  const overdueTasks = await Task.findAll({
    where: {
      due_date: { [Op.lt]: new Date() },
      status: { [Op.ne]: 'done' },
      assigned_to: { [Op.ne]: null },
    },
  });
  for (const task of overdueTasks) {
    const user = await User.findByPk(task.assigned_to);
    if (!user) continue;

    // In-app notification, at most once per task per 24h (the job runs hourly)
    try {
      const alreadyNotified = await notificationService.existsRecent(
        user.id, 'task', task.id, 'deadline', 24
      );
      if (!alreadyNotified) {
        await notificationService.notify(user.id, {
          projectId: await notificationService.getSectionProjectId(task.section_id),
          type: 'deadline',
          message: `Task "${task.title}" is overdue`,
          messageFa: `مهلت تسک «${task.title}» گذشته است`,
          link: `/sections/${task.section_id}/tasks`,
          entityType: 'task',
          entityId: task.id,
        });
      }
    } catch (err) {
      console.error('Failed to create overdue notification:', err.message);
    }

    if (user.email) {
      try {
        const language = user.language || 'en';
        const html = await renderEmailTemplate('taskOverdue', language, {
          username: user.username || user.email,
          taskTitle: task.title
        });
        await sendEmail({
          to: user.email,
          subject: language === 'fa' ? 'وظیفه سررسید گذشته' : 'Task Overdue',
          html,
          text: `Your task ${task.title} is overdue.`
        });
        console.log(`Sent overdue email to ${user.email} for task ${task.title}`);
      } catch (err) {
        console.error('Failed to send overdue email:', err.message);
      }
    }
  }
}

// If run directly, execute the job
if (require.main === module) {
  notifyOverdueTasks().then(() => {
    console.log('Overdue task notification job complete.');
    process.exit(0);
  });
}

module.exports = notifyOverdueTasks;
module.exports.notifyOverdueTasks = notifyOverdueTasks;
