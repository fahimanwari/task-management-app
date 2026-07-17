const { renderEmailTemplate, sendEmail } = require('../utils/email');

/**
 * Send task assignment notification email to the assignee.
 * @param {object} taskData - Task data including assignee, title, section, due_date
 */
async function sendTaskAssignmentEmail(taskData) {
  const { assignee, title, section, due_date } = taskData;

  // No email needed if no assignee or no email address
  if (!assignee || !assignee.email) return;

  const language = assignee.language || 'en';

  const html = await renderEmailTemplate('taskAssigned', language, {
    username: assignee.username || assignee.email,
    taskTitle: title,
    sectionName: section?.name || '',
    dueDate: due_date || ''
  });

  await sendEmail({
    to: assignee.email,
    subject: language === 'fa' ? 'وظیفه جدید به شما محول شد' : 'New Task Assigned to You',
    html,
    text: `You have been assigned a new task: ${title}`
  });
}

module.exports = { sendTaskAssignmentEmail };
