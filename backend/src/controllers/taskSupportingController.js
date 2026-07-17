const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const TaskComment = require('../models/TaskComment');
const TaskAttachment = require('../models/TaskAttachment');
const TaskActivity = require('../models/TaskActivity');
const Task = require('../models/Task');
const Section = require('../models/Section');
const SectionMembership = require('../models/SectionMembership');
const pool = require('../config/pool');
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const fileOrganization = require('../utils/fileOrganization');

// --- Task Comments ---
exports.addComment = async (req, res) => {
  try {
    const { id: task_id } = req.params;
    const { content } = req.body;
    const user_id = req.user.id;
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'متن کامنت الزامی است.' });
    }
    // Check if user is read only in the section
    const task = await Task.findByPk(task_id);
    if (task) {
      const membership = await SectionMembership.findOne({ where: { user_id, section_id: task.section_id } });
      if (membership && membership.access_level === 'read_only' && !isSuperAdminUser(req.user)) {
        return res.status(403).json({ message: 'کاربر فقط خواندنی نمی‌تواند کامنت اضافه کند.' });
      }
    }
    const comment = await TaskComment.create({ task_id, user_id, content: content.trim() });
    await TaskActivity.create({
      task_id,
      user_id,
      action: 'comment_add',
      details: { comment },
      created_at: new Date()
    });

    // Notifications: @mentioned users get a "mention"; creator, assignee and
    // project admins get a "comment" (mentioned users excluded so nobody is
    // notified twice; commenter always excluded)
    if (task) {
      const notificationService = require('../services/notificationService');
      const { resolveMentions, userCanAccessProject } = require('../utils/mentions');

      const mentionedIds = [];
      try {
        const projectId = await notificationService.getSectionProjectId(task.section_id);
        const mentioned = await resolveMentions(content);
        for (const m of mentioned) {
          if (String(m.id) === String(user_id)) continue;
          if (projectId && !(await userCanAccessProject(m.id, projectId))) continue;
          mentionedIds.push(String(m.id));
          await notificationService.notify(m.id, {
            projectId,
            type: 'mention',
            message: `${req.user.username} mentioned you in a comment on "${task.title}"`,
            messageFa: `${req.user.username} در نظری روی تسک «${task.title}» از شما نام برد`,
            link: `/sections/${task.section_id}/tasks`,
            actorId: user_id,
            entityType: 'task',
            entityId: task_id,
          });
        }
      } catch (mentionErr) {
        console.error('[addComment] Mention notification error:', mentionErr);
      }

      const commentRecipients = [task.created_by, task.assigned_to]
        .filter(idStr => idStr && !mentionedIds.includes(String(idStr)));
      const commentProjectId = await notificationService.getSectionProjectId(task.section_id);
      const adminIds = (await notificationService.getProjectAdminIds(commentProjectId))
        .filter(idStr => !mentionedIds.includes(String(idStr)));
      await notificationService.notifyMany([...adminIds, ...commentRecipients], {
        projectId: commentProjectId,
        type: 'comment',
        message: `${req.user.username} commented on "${task.title}"`,
        messageFa: `${req.user.username} روی تسک «${task.title}» نظر گذاشت`,
        link: `/sections/${task.section_id}/tasks`,
        actorId: user_id,
        entityType: 'task',
        entityId: task_id,
      });
    }
    // Fetch the full comment with user info
    const commentObj = comment.toJSON();
    const userRes = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [commentObj.user_id]);
    const user = userRes.rows[0] || null;
    commentObj.user = user;
    commentObj.author_name = user ? user.username : null;
    commentObj.author_email = user ? user.email : null;
    res.status(201).json({ success: true, data: commentObj, message: 'کامنت با موفقیت ثبت شد.' });
  } catch (err) {
    res.status(500).json({ message: 'خطا در ثبت کامنت.', error: err.message });
  }
};

exports.listComments = async (req, res) => {
  try {
    const { id: task_id } = req.params;
    const comments = await TaskComment.findAll({ where: { task_id }, order: [['created_at', 'ASC']] });

    const commentsWithUser = await Promise.all(comments.map(async (c) => {
      const comment = c.toJSON();
      const userRes = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [comment.user_id]);
      const user = userRes.rows[0] || null;
      comment.user = user;
      comment.author_name = user ? user.username : null;
      comment.author_email = user ? user.email : null;
      return comment;
    }));

    res.json({ success: true, data: commentsWithUser });
  } catch (err) {
    res.status(500).json({ message: 'Error listing comments', error: err.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const comment = await TaskComment.findByPk(commentId);
    if (!comment) return res.status(404).json({ message: 'کامنت پیدا نشد.' });
    // The comment's author or the super admin can delete it
    if (!isSuperAdminUser(req.user) && String(comment.user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: 'فقط نویسنده کامنت یا سوپر ادمین می‌تواند آن را حذف کند.' });
    }
    await comment.destroy();
    await TaskActivity.create({
      task_id: comment.task_id,
      user_id: req.user.id,
      action: 'comment_delete',
      details: { comment },
      created_at: new Date()
    });
    res.json({ success: true, message: 'کامنت با موفقیت حذف شد.' });
  } catch (err) {
    res.status(500).json({ message: 'خطا در حذف کامنت.', error: err.message });
  }
};

// --- Task Attachments ---
exports.addAttachment = async (req, res) => {
  try {
    const { id: task_id } = req.params;
    const user_id = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'فایل الزامی است.' });
    }
    if (req.file.size === 0) {
      return res.status(400).json({ message: 'فایل انتخاب شده خالی است.' });
    }
    if (req.file.mimetype === 'text/html') {
      return res.status(400).json({ message: 'آپلود فایل HTML مجاز نیست.' });
    }

    // Check if user is read only in the section
    const task = await Task.findByPk(task_id);
    if (task) {
      const membership = await SectionMembership.findOne({ where: { user_id, section_id: task.section_id } });
      if (membership && membership.access_level === 'read_only' && !isSuperAdminUser(req.user)) {
        return res.status(403).json({ message: 'کاربر فقط خواندنی نمی‌تواند فایل پیوست کند.' });
      }
    }

    const filename = req.file.originalname;

    // Get project and section info for organized file structure
    let projectId = null;
    let sectionId = null;
    if (task) {
      const section = await Section.findByPk(task.section_id);
      if (section) {
        projectId = section.project_id;
        sectionId = section.id;
      }
    }

    let url;
    if (projectId && sectionId) {
      const filePathInfo = await fileOrganization.getTaskAttachmentPath(
        projectId, sectionId, task_id, null, req.file.originalname, user_id
      );
      await fileOrganization.ensureDirectoryExists(path.dirname(filePathInfo.absolutePath));
      const moved = await fileOrganization.moveFileToOrganizedLocation(req.file.path, filePathInfo.absolutePath);
      if (moved) {
        url = `/${filePathInfo.relativePath}`;
      } else {
        url = `/uploads/${req.file.filename}`;
        console.warn('[ADD_ATTACHMENT] File organization failed, using fallback path');
      }
    } else {
      url = `/uploads/${req.file.filename}`;
    }

    const created = await TaskAttachment.create({
      task_id,
      user_id,
      filename: req.file.filename,
      original_name: req.file.originalname,
      file_path: req.file.path,
      file_size: req.file.size,
      mime_type: req.file.mimetype,
      url
    });

    const attachment = await TaskAttachment.findByPk(created.id);

    try {
      const attachmentObj = attachment.toJSON();
      const userRes = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [attachmentObj.user_id]);
      attachmentObj.user = userRes.rows[0] || null;

      await TaskActivity.create({
        task_id,
        user_id,
        action: 'attachment_add',
        details: { attachment: attachmentObj },
        created_at: new Date()
      });

      // Notify task creator, assignee and project admins (uploader excluded)
      if (task) {
        const notificationService = require('../services/notificationService');
        await notificationService.notifySectionProjectAdmins(task.section_id, {
          type: 'other',
          message: `${req.user.username} attached "${req.file.originalname}" to task "${task.title}"`,
          messageFa: `${req.user.username} فایل «${req.file.originalname}» را به تسک «${task.title}» پیوست کرد`,
          link: `/sections/${task.section_id}/tasks`,
          actorId: user_id,
          entityType: 'task',
          entityId: task_id,
        }, [task.created_by, task.assigned_to]);
      }

      res.status(201).json({ success: true, data: attachmentObj, message: 'پیوست با موفقیت ثبت شد.' });
    } catch (dbError) {
      console.error('[ADD_ATTACHMENT] Error fetching user info:', dbError);
      const attachmentObj = attachment.toJSON();
      attachmentObj.user = null;
      res.status(201).json({ success: true, data: attachmentObj, message: 'پیوست با موفقیت ثبت شد.' });
    }
  } catch (err) {
    console.error('[ADD_ATTACHMENT] General error:', err);
    res.status(500).json({ message: 'خطا در ثبت پیوست.', error: err.message });
  }
};

exports.listAttachments = async (req, res) => {
  try {
    const { id: task_id } = req.params;
    const attachments = await TaskAttachment.findAll({ where: { task_id }, order: [['created_at', 'ASC']] });

    const user_id = req.user.id;
    const task = await Task.findByPk(task_id);
    let isReadOnly = false;

    if (task) {
      const membership = await SectionMembership.findOne({ where: { user_id, section_id: task.section_id } });
      isReadOnly = membership && membership.access_level === 'read_only' && !isSuperAdminUser(req.user);
    }

    const attachmentsWithUser = await Promise.all(attachments.map(async (a) => {
      const attachment = a.toJSON();
      try {
        const userRes = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [attachment.user_id]);
        attachment.user = userRes.rows[0] || null;
        if (isReadOnly) delete attachment.url;
        return attachment;
      } catch (userError) {
        console.error('[LIST_ATTACHMENTS] Error fetching user for attachment:', userError);
        attachment.user = null;
        return attachment;
      }
    }));

    res.json({ success: true, data: attachmentsWithUser });
  } catch (err) {
    console.error('[LIST_ATTACHMENTS] Error:', err);
    res.status(500).json({ message: 'Error listing attachments', error: err.message });
  }
};

exports.deleteAttachment = async (req, res) => {
  try {
    const { attachmentId } = req.params;
    const attachment = await TaskAttachment.findByPk(attachmentId);
    if (!attachment) return res.status(404).json({ message: 'پیوست پیدا نشد.' });

    // The uploader or the super admin can delete an attachment
    if (!isSuperAdminUser(req.user) && String(attachment.user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: 'فقط آپلودکننده فایل یا سوپر ادمین می‌تواند آن را حذف کند.' });
    }

    const { deleteSingleTaskAttachment } = require('../utils/fileCleanup');
    let fileDeleted = false;
    try {
      fileDeleted = await deleteSingleTaskAttachment(attachmentId, pool);
    } catch (fileError) {
      console.error('[DELETE_ATTACHMENT] File cleanup error:', fileError);
    }

    await TaskActivity.create({
      task_id: attachment.task_id,
      user_id: req.user.id,
      action: 'attachment_delete',
      details: { attachment: attachment.toJSON(), fileDeleted },
      created_at: new Date()
    });

    res.json({ success: true, message: 'پیوست با موفقیت حذف شد.', fileDeleted });
  } catch (err) {
    console.error('[DELETE_ATTACHMENT] Error:', err);
    res.status(500).json({ message: 'خطا در حذف پیوست.', error: err.message });
  }
};

// --- Task Activity Logs ---
exports.listActivities = async (req, res) => {
  try {
    const { id: task_id } = req.params;
    const activities = await TaskActivity.findAll({ where: { task_id }, order: [['created_at', 'ASC']] });

    const activitiesWithUser = await Promise.all(activities.map(async (a) => {
      const activity = a.toJSON();
      const userRes = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [activity.user_id]);
      const user = userRes.rows[0] || null;
      activity.user = user;
      activity.user_name = user ? user.username : null;
      activity.user_email = user ? user.email : null;
      return activity;
    }));

    res.json({ success: true, data: activitiesWithUser });
  } catch (err) {
    res.status(500).json({ message: 'Error listing activities', error: err.message });
  }
}; 