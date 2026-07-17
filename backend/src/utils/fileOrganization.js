const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const pool = require('../config/pool');

/**
 * Enhanced File Organization System for Scalable Project Management
 * 
 * Structure with READABLE NAMES:
 * uploads/
 * ├── projects/
 * │   └── {projectName_safe}/
 * │       ├── chat/
 * │       │   └── {username}_{timestamp}_{originalName}
 * │       ├── tasks/
 * │       │   └── {sectionName_safe}/
 * │       │       └── {taskTitle_safe}/
 * │       │           └── {username}_{timestamp}_{originalName}
 * │       └── documents/
 * │           └── {username}_{timestamp}_{originalName}
 * ├── avatars/
 * │   └── {username}_{timestamp}_{originalName}
 * ├── temp/
 * │   └── {sessionId}_{timestamp}_{originalName}
 * └── system/
 *     ├── backups/
 *     └── logs/
 */

class FileOrganizationSystem {
  constructor() {
    this.baseUploadsDir = path.join(__dirname, '../../uploads');
    this.structure = {
      projects: 'projects',
      avatars: 'avatars',
      temp: 'temp',
      system: 'system'
    };
  }

  /**
   * Initialize the file organization structure
   */
  async initializeStructure() {
    try {
      const dirs = [
        this.baseUploadsDir,
        path.join(this.baseUploadsDir, this.structure.projects),
        path.join(this.baseUploadsDir, this.structure.avatars),
        path.join(this.baseUploadsDir, this.structure.temp),
        path.join(this.baseUploadsDir, this.structure.system),
        path.join(this.baseUploadsDir, this.structure.system, 'backups'),
        path.join(this.baseUploadsDir, this.structure.system, 'logs')
      ];

      for (const dir of dirs) {
        await this.ensureDirectoryExists(dir);
      }

      console.log('[FileOrganization] Directory structure initialized successfully');
    } catch (error) {
      console.error('[FileOrganization] Error initializing structure:', error);
      throw error;
    }
  }

  /**
   * Create project folder structure for a specific project
   */
  async createProjectFolders(projectId, projectName = null) {
    try {
      const safeProjectName = projectName ? this.sanitizeName(projectName) : projectId;
      const projectDir = path.join(this.baseUploadsDir, this.structure.projects, safeProjectName);
      
      const dirs = [
        projectDir,
        path.join(projectDir, 'chat'),
        path.join(projectDir, 'tasks'),
        path.join(projectDir, 'documents')
      ];

      for (const dir of dirs) {
        await this.ensureDirectoryExists(dir);
      }

      console.log(`[FileOrganization] Created project folders for: ${safeProjectName}`);
      return true;
    } catch (error) {
      console.error(`[FileOrganization] Error creating project folders for ${projectId}:`, error);
      return false;
    }
  }

  /**
   * Ensure directory exists, create if not
   */
  async ensureDirectoryExists(dirPath) {
    try {
      await fs.access(dirPath);
    } catch (error) {
      await fs.mkdir(dirPath, { recursive: true });
      console.log('[FileOrganization] Created directory:', dirPath);
    }
  }

  /**
   * Sanitize name for filesystem use
   * Converts names to safe, readable filenames
   */
  sanitizeName(name) {
    if (!name) return 'unnamed';
    
    return name
      .replace(/[<>:"/\\|?*]/g, '_')  // Replace invalid filename characters
      .replace(/\s+/g, '_')           // Replace spaces with underscores
      .replace(/[^a-zA-Z0-9_-]/g, '_') // Replace other non-alphanumeric chars
      .replace(/_+/g, '_')            // Replace multiple underscores with single
      .replace(/^_|_$/g, '')          // Remove leading/trailing underscores
      .substring(0, 100)              // Limit length
      .toLowerCase();                 // Convert to lowercase for consistency
  }

  /**
   * Get user information for filename generation
   */
  async getUserInfo(userId) {
    try {
      const result = await pool.query(
        'SELECT username, first_name, last_name FROM users WHERE id = $1',
        [userId]
      );
      if (result.rows.length > 0) {
        const user = result.rows[0];
        return {
          username: user.username,
          displayName: user.first_name && user.last_name
            ? `${user.first_name}_${user.last_name}`
            : user.username
        };
      }
      return { username: 'unknown_user', displayName: 'unknown_user' };
    } catch (error) {
      console.error('[FileOrganization] Error getting user info:', error);
      return { username: 'unknown_user', displayName: 'unknown_user' };
    }
  }

  /**
   * Get project information for filename generation
   */
  async getProjectInfo(projectId) {
    try {
      const result = await pool.query(
        'SELECT name FROM projects WHERE id = $1',
        [projectId]
      );
      if (result.rows.length > 0) {
        return {
          name: result.rows[0].name,
          safeName: this.sanitizeName(result.rows[0].name)
        };
      }
      return { name: 'Unknown Project', safeName: 'unknown_project' };
    } catch (error) {
      console.error('[FileOrganization] Error getting project info:', error);
      return { name: 'Unknown Project', safeName: 'unknown_project' };
    }
  }

  /**
   * Get section information for filename generation
   */
  async getSectionInfo(sectionId) {
    try {
      const result = await pool.query(
        'SELECT name FROM sections WHERE id = $1',
        [sectionId]
      );
      if (result.rows.length > 0) {
        return {
          name: result.rows[0].name,
          safeName: this.sanitizeName(result.rows[0].name)
        };
      }
      return { name: 'Unknown Section', safeName: 'unknown_section' };
    } catch (error) {
      console.error('[FileOrganization] Error getting section info:', error);
      return { name: 'Unknown Section', safeName: 'unknown_section' };
    }
  }

  /**
   * Get task information for filename generation
   */
  async getTaskInfo(taskId) {
    try {
      const result = await pool.query(
        'SELECT title FROM tasks WHERE id = $1',
        [taskId]
      );
      if (result.rows.length > 0) {
        return {
          title: result.rows[0].title,
          safeTitle: this.sanitizeName(result.rows[0].title)
        };
      }
      return { title: 'Unknown Task', safeTitle: 'unknown_task' };
    } catch (error) {
      console.error('[FileOrganization] Error getting task info:', error);
      return { title: 'Unknown Task', safeTitle: 'unknown_task' };
    }
  }

  /**
   * Generate readable filename with context
   */
  async generateReadableFilename(originalName, context = {}) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8); // Shorter random
    const extension = path.extname(originalName);
    const nameWithoutExt = path.basename(originalName, extension);
    
    // Clean the original name
    const cleanName = this.sanitizeName(nameWithoutExt).substring(0, 30);
    
    // Get user info
    let username = 'unknown';
    if (context.userId) {
      const userInfo = await this.getUserInfo(context.userId);
      username = userInfo.username;
    }
    
    // Build filename parts
    const parts = [username, timestamp, random, cleanName];
    
    // Create filename
    return `${parts.join('_')}${extension}`;
  }

  /**
   * Get file path for chat messages with readable names
   */
  async getChatFilePath(projectId, messageId, originalName, userId) {
    // Get project info for readable directory name
    const projectInfo = await this.getProjectInfo(projectId);
    const filename = await this.generateReadableFilename(originalName, { userId });
    
    return {
      relativePath: path.join(this.structure.projects, projectInfo.safeName, 'chat', filename),
      absolutePath: path.join(this.baseUploadsDir, this.structure.projects, projectInfo.safeName, 'chat', filename),
      filename,
      projectSafeName: projectInfo.safeName
    };
  }

  /**
   * Get file path for task attachments with readable names
   */
  async getTaskAttachmentPath(projectId, sectionId, taskId, attachmentId, originalName, userId) {
    // Get project, section, and task info for readable directory names
    const projectInfo = await this.getProjectInfo(projectId);
    const sectionInfo = await this.getSectionInfo(sectionId);
    const taskInfo = await this.getTaskInfo(taskId);
    const filename = await this.generateReadableFilename(originalName, { userId });
    
    return {
      relativePath: path.join(this.structure.projects, projectInfo.safeName, 'tasks', sectionInfo.safeName, taskInfo.safeTitle, filename),
      absolutePath: path.join(this.baseUploadsDir, this.structure.projects, projectInfo.safeName, 'tasks', sectionInfo.safeName, taskInfo.safeTitle, filename),
      filename,
      projectSafeName: projectInfo.safeName,
      sectionSafeName: sectionInfo.safeName,
      taskSafeTitle: taskInfo.safeTitle
    };
  }

  /**
   * Get file path for project documents with readable names
   */
  async getProjectDocumentPath(projectId, documentId, originalName, userId) {
    // Get project info for readable directory name
    const projectInfo = await this.getProjectInfo(projectId);
    const filename = await this.generateReadableFilename(originalName, { userId });
    
    return {
      relativePath: path.join(this.structure.projects, projectInfo.safeName, 'documents', filename),
      absolutePath: path.join(this.baseUploadsDir, this.structure.projects, projectInfo.safeName, 'documents', filename),
      filename,
      projectSafeName: projectInfo.safeName
    };
  }

  /**
   * Get file path for user avatars with readable names
   */
  async getAvatarPath(userId, originalName) {
    const filename = await this.generateReadableFilename(originalName, { userId });
    
    return {
      relativePath: path.join(this.structure.avatars, filename),
      absolutePath: path.join(this.baseUploadsDir, this.structure.avatars, filename),
      filename
    };
  }

  /**
   * Get temporary file path
   */
  getTempFilePath(sessionId, originalName) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = path.extname(originalName);
    const nameWithoutExt = path.basename(originalName, extension);
    const cleanName = this.sanitizeName(nameWithoutExt).substring(0, 30);
    
    const filename = `${sessionId}_${timestamp}_${random}_${cleanName}${extension}`;
    
    return {
      relativePath: path.join(this.structure.temp, filename),
      absolutePath: path.join(this.baseUploadsDir, this.structure.temp, filename),
      filename
    };
  }

  /**
   * Move file to organized location
   */
  async moveFileToOrganizedLocation(sourcePath, targetPath) {
    try {
      // Ensure target directory exists
      await this.ensureDirectoryExists(path.dirname(targetPath));
      
      // Move the file
      await fs.rename(sourcePath, targetPath);
      
      console.log('[FileOrganization] File moved:', sourcePath, '->', targetPath);
      return true;
    } catch (error) {
      console.error('[FileOrganization] Error moving file:', error);
      return false;
    }
  }

  /**
   * Copy file to organized location (for cases where we can't move)
   */
  async copyFileToOrganizedLocation(sourcePath, targetPath) {
    try {
      // Ensure target directory exists
      await this.ensureDirectoryExists(path.dirname(targetPath));
      
      // Copy the file
      await fs.copyFile(sourcePath, targetPath);
      
      console.log('[FileOrganization] File copied:', sourcePath, '->', targetPath);
      return true;
    } catch (error) {
      console.error('[FileOrganization] Error copying file:', error);
      return false;
    }
  }

  /**
   * Get file info from path
   */
  parseFilePath(filePath) {
    const relativePath = filePath.replace(this.baseUploadsDir, '').replace(/^[\/\\]/, '');
    const parts = relativePath.split(path.sep);
    
    const info = {
      type: parts[0], // projects, avatars, temp, system
      relativePath,
      absolutePath: filePath
    };
    
    if (parts[0] === 'projects' && parts.length >= 3) {
      info.projectName = parts[1]; // This is now the safe project name
      info.category = parts[2]; // chat, tasks, documents
      
      if (parts[2] === 'chat' && parts.length >= 4) {
        // Parse filename: username_timestamp_random_originalname.ext
        const filenameParts = parts[3].split('_');
        if (filenameParts.length >= 4) {
          info.username = filenameParts[0];
          info.timestamp = filenameParts[1];
          info.originalName = filenameParts.slice(3).join('_').replace(/\.[^/.]+$/, '');
        }
      } else if (parts[2] === 'tasks' && parts.length >= 6) {
        info.sectionName = parts[3]; // Safe section name
        info.taskTitle = parts[4]; // Safe task title
        // Parse filename: username_timestamp_random_originalname.ext
        const filenameParts = parts[5].split('_');
        if (filenameParts.length >= 4) {
          info.username = filenameParts[0];
          info.timestamp = filenameParts[1];
          info.originalName = filenameParts.slice(3).join('_').replace(/\.[^/.]+$/, '');
        }
      } else if (parts[2] === 'documents' && parts.length >= 4) {
        // Parse filename: username_timestamp_random_originalname.ext
        const filenameParts = parts[3].split('_');
        if (filenameParts.length >= 4) {
          info.username = filenameParts[0];
          info.timestamp = filenameParts[1];
          info.originalName = filenameParts.slice(3).join('_').replace(/\.[^/.]+$/, '');
        }
      }
    } else if (parts[0] === 'avatars' && parts.length >= 2) {
      // Parse filename: username_timestamp_random_originalname.ext
      const filenameParts = parts[1].split('_');
      if (filenameParts.length >= 4) {
        info.username = filenameParts[0];
        info.timestamp = filenameParts[1];
        info.originalName = filenameParts.slice(3).join('_').replace(/\.[^/.]+$/, '');
      }
    }
    
    return info;
  }

  /**
   * Resolve file path from URL (handles both old and new structures)
   */
  resolveFilePathFromUrl(fileUrl) {
    if (!fileUrl) return null;
    
    // Remove leading slash if present
    const cleanUrl = fileUrl.startsWith('/') ? fileUrl.substring(1) : fileUrl;
    
    // If it's already in the new structure, use it directly
    if (cleanUrl.startsWith('projects/') || cleanUrl.startsWith('avatars/')) {
      return path.join(this.baseUploadsDir, cleanUrl);
    }
    
    // If it's in the old structure (uploads/filename), convert it
    if (cleanUrl.startsWith('uploads/')) {
      const filename = path.basename(cleanUrl);
      // For now, look in the old location
      return path.join(this.baseUploadsDir, filename);
    }
    
    // If it's just a filename, assume it's in the old location
    return path.join(this.baseUploadsDir, cleanUrl);
  }

  /**
   * Get organized URL from file path
   */
  getOrganizedUrl(filePath) {
    const relativePath = filePath.replace(this.baseUploadsDir, '').replace(/^[\/\\]/, '');
    return `/${relativePath}`;
  }

  /**
   * Clean up orphaned files
   */
  async cleanupOrphanedFiles() {
    try {
      console.log('[FileOrganization] Starting orphaned file cleanup...');
      
      const tempDir = path.join(this.baseUploadsDir, this.structure.temp);
      const tempFiles = await fs.readdir(tempDir);
      
      const now = Date.now();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      for (const file of tempFiles) {
        const filePath = path.join(tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          await fs.unlink(filePath);
          console.log('[FileOrganization] Cleaned up temp file:', file);
        }
      }
      
      console.log('[FileOrganization] Orphaned file cleanup completed');
    } catch (error) {
      console.error('[FileOrganization] Error during cleanup:', error);
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats() {
    try {
      const stats = {
        total: 0,
        projects: 0,
        avatars: 0,
        temp: 0,
        system: 0,
        breakdown: {}
      };
      
      // Scan projects directory
      const projectsDir = path.join(this.baseUploadsDir, this.structure.projects);
      if (await this.directoryExists(projectsDir)) {
        const projects = await fs.readdir(projectsDir);
        stats.projects = projects.length;
        
        for (const projectName of projects) {
          const projectPath = path.join(projectsDir, projectName);
          const projectSize = await this.getDirectorySize(projectPath);
          stats.total += projectSize;
          stats.breakdown[projectName] = projectSize;
        }
      }
      
      // Scan other directories
      const avatarsDir = path.join(this.baseUploadsDir, this.structure.avatars);
      if (await this.directoryExists(avatarsDir)) {
        stats.avatars = await this.getDirectorySize(avatarsDir);
        stats.total += stats.avatars;
      }
      
      const tempDir = path.join(this.baseUploadsDir, this.structure.temp);
      if (await this.directoryExists(tempDir)) {
        stats.temp = await this.getDirectorySize(tempDir);
        stats.total += stats.temp;
      }
      
      const systemDir = path.join(this.baseUploadsDir, this.structure.system);
      if (await this.directoryExists(systemDir)) {
        stats.system = await this.getDirectorySize(systemDir);
        stats.total += stats.system;
      }
      
      return stats;
    } catch (error) {
      console.error('[FileOrganization] Error getting storage stats:', error);
      return null;
    }
  }

  /**
   * Check if directory exists
   */
  async directoryExists(dirPath) {
    try {
      await fs.access(dirPath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get directory size recursively
   */
  async getDirectorySize(dirPath) {
    try {
      const files = await fs.readdir(dirPath);
      let totalSize = 0;
      
      for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stats = await fs.stat(filePath);
        
        if (stats.isDirectory()) {
          totalSize += await this.getDirectorySize(filePath);
        } else {
          totalSize += stats.size;
        }
      }
      
      return totalSize;
    } catch (error) {
      console.error('[FileOrganization] Error calculating directory size:', error);
      return 0;
    }
  }

  /**
   * Migrate existing files to new structure
   */
  async migrateExistingFiles() {
    try {
      console.log('[FileOrganization] Starting file migration...');
      
      const files = await fs.readdir(this.baseUploadsDir);
      let migratedCount = 0;
      
      for (const file of files) {
        if (file === 'avatars' || file === 'projects' || file === 'temp' || file === 'system') {
          continue; // Skip our new directories
        }
        
        const filePath = path.join(this.baseUploadsDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.isFile()) {
          // Determine file type and move accordingly
          // This is a simplified migration - in production, you'd need more sophisticated logic
          const tempPath = path.join(this.baseUploadsDir, this.structure.temp, file);
          await fs.rename(filePath, tempPath);
          migratedCount++;
        }
      }
      
      console.log(`[FileOrganization] Migrated ${migratedCount} files to temp directory`);
      return migratedCount;
    } catch (error) {
      console.error('[FileOrganization] Error during migration:', error);
      return 0;
    }
  }
}

// Create singleton instance
const fileOrganization = new FileOrganizationSystem();

module.exports = fileOrganization; 