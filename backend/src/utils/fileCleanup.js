const fs = require('fs').promises;
const path = require('path');
const fileOrganization = require('./fileOrganization');

/**
 * Enhanced file cleanup system for the new file organization structure
 */

/**
 * Delete all files for a specific task
 * @param {string} taskId - Task ID
 * @param {Object} db - Database client
 * @returns {Promise<number>} - Number of files deleted
 */
async function deleteTaskFiles(taskId, db) {
  try {
    console.log(`[FileCleanup] Deleting files for task: ${taskId}`);
    
    // Get task information
    const taskResult = await db.query(`
      SELECT t.id, t.title, s.id as section_id, s.name as section_name, p.id as project_id, p.name as project_name
      FROM tasks t
      JOIN sections s ON t.section_id = s.id
      JOIN projects p ON s.project_id = p.id
      WHERE t.id = $1
    `, [taskId]);
    
    if (taskResult.rows.length === 0) {
      console.log(`[FileCleanup] Task not found: ${taskId}`);
      return 0;
    }
    
    const task = taskResult.rows[0];
    
    // Get all task attachments
    const attachmentsResult = await db.query(`
      SELECT id, url, original_name, file_path
      FROM task_attachments 
      WHERE task_id = $1
    `, [taskId]);
    
    let deletedCount = 0;
    
    // Delete physical files
    for (const attachment of attachmentsResult.rows) {
      try {
        if (attachment.url && attachment.url.startsWith('/')) {
          // New file organization structure
          const filePath = path.join(__dirname, '../../uploads', attachment.url.substring(1));
          
          try {
            await fs.access(filePath);
            await fs.unlink(filePath);
            console.log(`[FileCleanup] Deleted task attachment: ${attachment.original_name}`);
            deletedCount++;
          } catch (error) {
            console.log(`[FileCleanup] File not found: ${attachment.original_name}`);
          }
        } else if (attachment.file_path) {
          // Old file structure
          try {
            await fs.access(attachment.file_path);
            await fs.unlink(attachment.file_path);
            console.log(`[FileCleanup] Deleted old task attachment: ${attachment.original_name}`);
            deletedCount++;
          } catch (error) {
            console.log(`[FileCleanup] Old file not found: ${attachment.original_name}`);
          }
        }
      } catch (error) {
        console.error(`[FileCleanup] Failed to delete task attachment ${attachment.original_name}:`, error.message);
      }
    }
    
    // Delete task attachments from database
    await db.query('DELETE FROM task_attachments WHERE task_id = $1', [taskId]);
    
    // Delete task activities
    await db.query('DELETE FROM task_activities WHERE task_id = $1', [taskId]);
    
    // Delete task comments
    await db.query('DELETE FROM task_comments WHERE task_id = $1', [taskId]);
    
    console.log(`[FileCleanup] Deleted ${deletedCount} files for task: ${task.title}`);
    return deletedCount;
  } catch (error) {
    console.error('[FileCleanup] Error deleting task files:', error);
    throw error;
  }
}

/**
 * Delete all files for a specific section (including all tasks in the section)
 * @param {string} sectionId - Section ID
 * @param {Object} db - Database client
 * @returns {Promise<number>} - Number of files deleted
 */
async function deleteSectionFiles(sectionId, db) {
  try {
    console.log(`[FileCleanup] Deleting files for section: ${sectionId}`);
    
    // Get section information
    const sectionResult = await db.query(`
      SELECT s.id, s.name, p.id as project_id, p.name as project_name
      FROM sections s
      JOIN projects p ON s.project_id = p.id
      WHERE s.id = $1
    `, [sectionId]);
    
    if (sectionResult.rows.length === 0) {
      console.log(`[FileCleanup] Section not found: ${sectionId}`);
      return 0;
    }
    
    const section = sectionResult.rows[0];
    
    // Get all tasks in this section
    const tasksResult = await db.query('SELECT id FROM tasks WHERE section_id = $1', [sectionId]);
    const taskIds = tasksResult.rows.map(row => row.id);
    
    let totalDeletedCount = 0;
    
    // Delete files for each task
    for (const taskId of taskIds) {
      const deletedCount = await deleteTaskFiles(taskId, db);
      totalDeletedCount += deletedCount;
    }
    
    // Delete tasks from database
    await db.query('DELETE FROM tasks WHERE section_id = $1', [sectionId]);
    
    // Delete section memberships
    await db.query('DELETE FROM section_memberships WHERE section_id = $1', [sectionId]);
    
    console.log(`[FileCleanup] Deleted ${totalDeletedCount} files for section: ${section.name}`);
    return totalDeletedCount;
  } catch (error) {
    console.error('[FileCleanup] Error deleting section files:', error);
    throw error;
  }
}

/**
 * Delete all files for a specific project (including all sections and tasks)
 * @param {string} projectId - Project ID
 * @param {Object} db - Database client
 * @returns {Promise<number>} - Number of files deleted
 */
async function deleteProjectFiles(projectId, db) {
  try {
    console.log(`[FileCleanup] Deleting files for project: ${projectId}`);
    
    // Get project information
    const projectResult = await db.query('SELECT id, name FROM projects WHERE id = $1', [projectId]);
    
    if (projectResult.rows.length === 0) {
      console.log(`[FileCleanup] Project not found: ${projectId}`);
      return 0;
    }
    
    const project = projectResult.rows[0];
    
    // Get all sections in this project
    const sectionsResult = await db.query('SELECT id FROM sections WHERE project_id = $1', [projectId]);
    const sectionIds = sectionsResult.rows.map(row => row.id);
    
    let totalDeletedCount = 0;
    
    // Delete files for each section
    for (const sectionId of sectionIds) {
      const deletedCount = await deleteSectionFiles(sectionId, db);
      totalDeletedCount += deletedCount;
    }
    
    // Delete sections from database
    await db.query('DELETE FROM sections WHERE project_id = $1', [projectId]);
    
    // Delete project chat files
    const chatFilesResult = await db.query(`
      SELECT pcm.id, pcm.file_url, pcm.original_filename
      FROM project_chat_messages pcm
      JOIN project_chats pc ON pcm.chat_id = pc.id
      WHERE pc.project_id = $1 AND pcm.file_url IS NOT NULL
    `, [projectId]);
    
    // Delete physical chat files
    for (const chatFile of chatFilesResult.rows) {
      try {
        if (chatFile.file_url && chatFile.file_url.startsWith('/')) {
          const filePath = path.join(__dirname, '../../uploads', chatFile.file_url.substring(1));
          
          try {
            await fs.access(filePath);
            await fs.unlink(filePath);
            console.log(`[FileCleanup] Deleted chat file: ${chatFile.original_filename}`);
            totalDeletedCount++;
          } catch (error) {
            console.log(`[FileCleanup] Chat file not found: ${chatFile.original_filename}`);
          }
        }
      } catch (error) {
        console.error(`[FileCleanup] Failed to delete chat file ${chatFile.original_filename}:`, error.message);
      }
    }
    
    // Delete project chat messages
    await db.query(`
      DELETE FROM project_chat_messages 
      WHERE chat_id IN (SELECT id FROM project_chats WHERE project_id = $1)
    `, [projectId]);
    
    // Delete project chats
    await db.query('DELETE FROM project_chats WHERE project_id = $1', [projectId]);
    
    // Delete project memberships
    await db.query('DELETE FROM project_memberships WHERE project_id = $1', [projectId]);
    
    // Try to delete the project directory structure
    try {
      const projectSafeName = fileOrganization.sanitizeName(project.name);
      const projectDir = path.join(__dirname, '../../uploads/projects', projectSafeName);
      
      // Check if directory exists and delete it
      try {
        await fs.access(projectDir);
        await fs.rm(projectDir, { recursive: true, force: true });
        console.log(`[FileCleanup] Deleted project directory: ${projectSafeName}`);
      } catch (error) {
        console.log(`[FileCleanup] Project directory not found: ${projectSafeName}`);
      }
    } catch (error) {
      console.error(`[FileCleanup] Failed to delete project directory:`, error.message);
    }
    
    console.log(`[FileCleanup] Deleted ${totalDeletedCount} files for project: ${project.name}`);
    return totalDeletedCount;
  } catch (error) {
    console.error('[FileCleanup] Error deleting project files:', error);
    throw error;
  }
}

/**
 * Clean up orphaned files that are not referenced in the database
 * @param {Object} db - Database client
 * @returns {Promise<number>} - Number of files cleaned up
 */
async function cleanupOrphanedFiles(db) {
  try {
    console.log('[FileCleanup] Starting orphaned file cleanup...');
    
    const uploadsDir = path.join(__dirname, '../../uploads');
    
    // Check if uploads directory exists
    try {
      await fs.access(uploadsDir);
    } catch (error) {
      console.log('[FileCleanup] Uploads directory does not exist, nothing to clean');
      return 0;
    }
    
    // Get all files in uploads directory recursively
    const getAllFiles = async (dir) => {
      const files = [];
      const items = await fs.readdir(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stats = await fs.stat(fullPath);
        
        if (stats.isDirectory()) {
          const subFiles = await getAllFiles(fullPath);
          files.push(...subFiles);
        } else {
          files.push(fullPath);
        }
      }
      
      return files;
    };
    
    const allFiles = await getAllFiles(uploadsDir);
    console.log(`[FileCleanup] Found ${allFiles.length} files in uploads directory`);
    
    // Get all file URLs from database (both chat and task attachments)
    const chatFilesResult = await db.query(`
      SELECT file_url 
      FROM project_chat_messages 
      WHERE file_url IS NOT NULL AND deleted_at IS NULL
    `);
    
    const taskFilesResult = await db.query(`
      SELECT url 
      FROM task_attachments 
      WHERE url IS NOT NULL
    `);
    
    const dbFiles = new Set();
    
    // Add chat files
    for (const row of chatFilesResult.rows) {
      if (row.file_url && row.file_url.startsWith('/')) {
        const filePath = path.join(__dirname, '../../uploads', row.file_url.substring(1));
        dbFiles.add(filePath);
      }
    }
    
    // Add task attachment files
    for (const row of taskFilesResult.rows) {
      if (row.url && row.url.startsWith('/')) {
        const filePath = path.join(__dirname, '../../uploads', row.url.substring(1));
        dbFiles.add(filePath);
      }
    }
    
    console.log(`[FileCleanup] Found ${dbFiles.size} files referenced in database`);
    
    let cleanedCount = 0;
    const errors = [];
    
    for (const filePath of allFiles) {
      if (!dbFiles.has(filePath)) {
        try {
          await fs.unlink(filePath);
          cleanedCount++;
          console.log(`[FileCleanup] Deleted orphaned file: ${path.basename(filePath)}`);
        } catch (error) {
          errors.push({ file: path.basename(filePath), error: error.message });
          console.error(`[FileCleanup] Failed to delete file ${path.basename(filePath)}:`, error.message);
        }
      }
    }
    
    console.log(`[FileCleanup] Cleanup completed. Deleted ${cleanedCount} orphaned files`);
    
    if (errors.length > 0) {
      console.error(`[FileCleanup] ${errors.length} errors occurred during cleanup:`, errors);
    }
    
    return cleanedCount;
  } catch (error) {
    console.error('[FileCleanup] Error during cleanup:', error);
    throw error;
  }
}

/**
 * Get storage usage statistics for a user
 * @param {string} userId - User ID
 * @param {Object} db - Database client
 * @returns {Promise<Object>} - Storage statistics
 */
async function getUserStorageStats(userId, db) {
  try {
    const result = await db.query(`
      SELECT 
        COUNT(*) as file_count,
        COALESCE(SUM(file_size), 0) as total_size,
        COALESCE(AVG(file_size), 0) as avg_file_size,
        MIN(created_at) as first_upload,
        MAX(created_at) as last_upload
      FROM project_chat_messages 
      WHERE user_id = $1 AND file_size IS NOT NULL AND deleted_at IS NULL
    `, [userId]);
    
    const stats = result.rows[0];
    return {
      fileCount: parseInt(stats.file_count) || 0,
      totalSize: parseInt(stats.total_size) || 0,
      avgFileSize: parseInt(stats.avg_file_size) || 0,
      firstUpload: stats.first_upload,
      lastUpload: stats.last_upload
    };
  } catch (error) {
    console.error('[FileCleanup] Error getting user storage stats:', error);
    throw error;
  }
}

/**
 * Get storage usage statistics for all users
 * @param {Object} db - Database client
 * @returns {Promise<Array>} - Array of user storage statistics
 */
async function getAllUsersStorageStats(db) {
  try {
    const result = await db.query(`
      SELECT 
        u.id,
        u.username,
        u.first_name,
        u.last_name,
        u.email,
        COUNT(pcm.id) as file_count,
        COALESCE(SUM(pcm.file_size), 0) as total_size,
        COALESCE(AVG(pcm.file_size), 0) as avg_file_size,
        MIN(pcm.created_at) as first_upload,
        MAX(pcm.created_at) as last_upload
      FROM users u
      LEFT JOIN project_chat_messages pcm ON u.id = pcm.user_id 
        AND pcm.file_size IS NOT NULL 
        AND pcm.deleted_at IS NULL
      GROUP BY u.id, u.username, u.first_name, u.last_name, u.email
      ORDER BY total_size DESC
    `);
    
    return result.rows.map(row => ({
      userId: row.id,
      username: row.username,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      fileCount: parseInt(row.file_count) || 0,
      totalSize: parseInt(row.total_size) || 0,
      avgFileSize: parseInt(row.avg_file_size) || 0,
      firstUpload: row.first_upload,
      lastUpload: row.last_upload
    }));
  } catch (error) {
    console.error('[FileCleanup] Error getting all users storage stats:', error);
    throw error;
  }
}

/**
 * Get storage usage statistics for a project
 * @param {string} projectId - Project ID
 * @param {Object} db - Database client
 * @returns {Promise<Object>} - Project storage statistics
 */
async function getProjectStorageStats(projectId, db) {
  try {
    const result = await db.query(`
      SELECT 
        COUNT(pcm.id) as file_count,
        COALESCE(SUM(pcm.file_size), 0) as total_size,
        COALESCE(AVG(pcm.file_size), 0) as avg_file_size,
        MIN(pcm.created_at) as first_upload,
        MAX(pcm.created_at) as last_upload
      FROM project_chat_messages pcm
      JOIN project_chats pc ON pcm.chat_id = pc.id
      WHERE pc.project_id = $1 
        AND pcm.file_size IS NOT NULL 
        AND pcm.deleted_at IS NULL
    `, [projectId]);
    
    const stats = result.rows[0];
    return {
      fileCount: parseInt(stats.file_count) || 0,
      totalSize: parseInt(stats.total_size) || 0,
      avgFileSize: parseInt(stats.avg_file_size) || 0,
      firstUpload: stats.first_upload,
      lastUpload: stats.last_upload
    };
  } catch (error) {
    console.error('[FileCleanup] Error getting project storage stats:', error);
    throw error;
  }
}

/**
 * Delete files for a specific user
 * @param {string} userId - User ID
 * @param {Object} db - Database client
 * @returns {Promise<number>} - Number of files deleted
 */
async function deleteUserFiles(userId, db) {
  try {
    console.log(`[FileCleanup] Deleting files for user: ${userId}`);
    
    // Get all file URLs for the user
    const result = await db.query(`
      SELECT file_url 
      FROM project_chat_messages 
      WHERE user_id = $1 AND file_url IS NOT NULL AND deleted_at IS NULL
    `, [userId]);
    
    let deletedCount = 0;
    const uploadsDir = path.join(__dirname, '../../uploads');
    
    for (const row of result.rows) {
      try {
        const filename = path.basename(row.file_url);
        const filePath = path.join(uploadsDir, filename);
        
        // Check if file exists before deleting
        try {
          await fs.access(filePath);
        } catch (error) {
          console.log(`[FileCleanup] File not found: ${filename}`);
          continue;
        }
        
        await fs.unlink(filePath);
        deletedCount++;
        console.log(`[FileCleanup] Deleted file: ${filename}`);
      } catch (error) {
        console.error(`[FileCleanup] Failed to delete file ${row.file_url}:`, error.message);
      }
    }
    
    // Mark messages as deleted in database
    await db.query(`
      UPDATE project_chat_messages 
      SET deleted_at = NOW() 
      WHERE user_id = $1 AND file_url IS NOT NULL AND deleted_at IS NULL
    `, [userId]);
    
    console.log(`[FileCleanup] Deleted ${deletedCount} files for user ${userId}`);
    return deletedCount;
  } catch (error) {
    console.error('[FileCleanup] Error deleting user files:', error);
    throw error;
  }
}

/**
 * Get total storage usage across all users
 * @param {Object} db - Database client
 * @returns {Promise<Object>} - Total storage statistics
 */
async function getTotalStorageStats(db) {
  try {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_files,
        COALESCE(SUM(file_size), 0) as total_size,
        COALESCE(AVG(file_size), 0) as avg_file_size,
        COUNT(DISTINCT user_id) as unique_users,
        MIN(created_at) as first_upload,
        MAX(created_at) as last_upload
      FROM project_chat_messages 
      WHERE file_size IS NOT NULL AND deleted_at IS NULL
    `);
    
    const stats = result.rows[0];
    return {
      totalFiles: parseInt(stats.total_files) || 0,
      totalSize: parseInt(stats.total_size) || 0,
      avgFileSize: parseInt(stats.avg_file_size) || 0,
      uniqueUsers: parseInt(stats.unique_users) || 0,
      firstUpload: stats.first_upload,
      lastUpload: stats.last_upload
    };
  } catch (error) {
    console.error('[FileCleanup] Error getting total storage stats:', error);
    throw error;
  }
}

/**
 * Schedule periodic cleanup (can be called from a cron job)
 * @param {Object} db - Database client
 * @returns {Promise<Object>} - Cleanup results
 */
async function performPeriodicCleanup(db) {
  try {
    console.log('[FileCleanup] Starting periodic cleanup...');
    
    const startTime = Date.now();
    
    // Clean up orphaned files
    const orphanedFilesDeleted = await cleanupOrphanedFiles(db);
    
    // Get storage statistics
    const totalStats = await getTotalStorageStats(db);
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    const results = {
      orphanedFilesDeleted,
      totalStats,
      duration,
      timestamp: new Date().toISOString()
    };
    
    console.log('[FileCleanup] Periodic cleanup completed:', results);
    return results;
  } catch (error) {
    console.error('[FileCleanup] Error during periodic cleanup:', error);
    throw error;
  }
}

/**
 * Delete a single task attachment file
 * @param {string} attachmentId - Attachment ID
 * @param {Object} db - Database client
 * @returns {Promise<boolean>} - True if file was deleted successfully
 */
async function deleteSingleTaskAttachment(attachmentId, db) {
  try {
    console.log(`[FileCleanup] Deleting single task attachment: ${attachmentId}`);
    
    // Get attachment information
    const result = await db.query(`
      SELECT ta.id, ta.url, ta.original_name, ta.file_path
      FROM task_attachments ta
      WHERE ta.id = $1
    `, [attachmentId]);
    
    if (result.rows.length === 0) {
      console.log(`[FileCleanup] Attachment not found: ${attachmentId}`);
      return false;
    }
    
    const attachment = result.rows[0];
    
    // Delete physical file
    let fileDeleted = false;
    try {
      if (attachment.url && attachment.url.startsWith('/')) {
        // New file organization structure
        const filePath = path.join(__dirname, '../../uploads', attachment.url.substring(1));
        
        try {
          await fs.access(filePath);
          await fs.unlink(filePath);
          console.log(`[FileCleanup] Deleted task attachment file: ${attachment.original_name}`);
          fileDeleted = true;
        } catch (error) {
          if (error.code === 'ENOENT') {
            console.log(`[FileCleanup] Task attachment file not found: ${attachment.original_name}`);
          } else {
            console.error(`[FileCleanup] Error deleting task attachment file: ${attachment.original_name}`, error);
          }
        }
      } else if (attachment.file_path) {
        // Old file structure
        try {
          await fs.access(attachment.file_path);
          await fs.unlink(attachment.file_path);
          console.log(`[FileCleanup] Deleted old task attachment file: ${attachment.original_name}`);
          fileDeleted = true;
        } catch (error) {
          if (error.code === 'ENOENT') {
            console.log(`[FileCleanup] Old task attachment file not found: ${attachment.original_name}`);
          } else {
            console.error(`[FileCleanup] Error deleting old task attachment file: ${attachment.original_name}`, error);
          }
        }
      }
    } catch (fileError) {
      console.error(`[FileCleanup] File deletion error for attachment ${attachmentId}:`, fileError);
    }
    
    // Delete attachment from database
    await db.query('DELETE FROM task_attachments WHERE id = $1', [attachmentId]);
    console.log(`[FileCleanup] Deleted task attachment from database: ${attachmentId}`);
    
    return fileDeleted;
  } catch (error) {
    console.error('[FileCleanup] Error deleting single task attachment:', error);
    return false;
  }
}

/**
 * Delete a single chat message file
 * @param {string} messageId - Message ID
 * @param {Object} db - Database client
 * @returns {Promise<boolean>} - True if file was deleted successfully
 */
async function deleteSingleChatMessageFile(messageId, db) {
  try {
    console.log(`[FileCleanup] Deleting single chat message file: ${messageId}`);
    
    // Get message information
    const result = await db.query(`
      SELECT pcm.id, pcm.file_url, pcm.original_filename
      FROM project_chat_messages pcm
      WHERE pcm.id = $1 AND pcm.file_url IS NOT NULL
    `, [messageId]);
    
    if (result.rows.length === 0) {
      console.log(`[FileCleanup] Chat message not found or has no file: ${messageId}`);
      return false;
    }
    
    const message = result.rows[0];
    
    // Delete physical file
    let fileDeleted = false;
    try {
      if (message.file_url && message.file_url.startsWith('/')) {
        const filePath = path.join(__dirname, '../../uploads', message.file_url.substring(1));
        
        try {
          await fs.access(filePath);
          await fs.unlink(filePath);
          console.log(`[FileCleanup] Deleted chat message file: ${message.original_filename}`);
          fileDeleted = true;
        } catch (error) {
          if (error.code === 'ENOENT') {
            console.log(`[FileCleanup] Chat message file not found: ${message.original_filename}`);
          } else {
            console.error(`[FileCleanup] Error deleting chat message file: ${message.original_filename}`, error);
          }
        }
      }
    } catch (fileError) {
      console.error(`[FileCleanup] File deletion error for message ${messageId}:`, fileError);
    }
    
    // Soft delete the message (set deleted_at)
    await db.query('UPDATE project_chat_messages SET deleted_at = NOW() WHERE id = $1', [messageId]);
    console.log(`[FileCleanup] Soft deleted chat message: ${messageId}`);
    
    return fileDeleted;
  } catch (error) {
    console.error('[FileCleanup] Error deleting single chat message file:', error);
    return false;
  }
}

module.exports = {
  cleanupOrphanedFiles,
  getUserStorageStats,
  getAllUsersStorageStats,
  getProjectStorageStats,
  deleteUserFiles,
  deleteTaskFiles,
  deleteSectionFiles,
  deleteProjectFiles,
  getTotalStorageStats,
  performPeriodicCleanup,
  deleteSingleTaskAttachment,
  deleteSingleChatMessageFile
}; 