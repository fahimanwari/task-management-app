const fileOrganization = require('./fileOrganization');
const path = require('path');
const fs = require('fs').promises;
const pool = require('../config/pool');
require('dotenv').config();

/**
 * File Structure Migration Script
 *
 * This script:
 * 1. Initializes the new organized file structure
 * 2. Migrates existing files to appropriate locations
 * 3. Updates database records with new file paths
 * 4. Cleans up orphaned files
 */

class FileStructureMigration {

  async initializeStructure() {
    console.log('[Migration] Initializing new file structure...');
    await fileOrganization.initializeStructure();
    console.log('[Migration] File structure initialized successfully');
  }

  async migrateChatFiles() {
    console.log('[Migration] Migrating chat files...');

    const result = await pool.query(`
      SELECT
        pcm.id as message_id,
        pcm.file_url,
        pcm.original_filename,
        pcm.user_id,
        pc.project_id
      FROM project_chat_messages pcm
      JOIN project_chats pc ON pcm.chat_id = pc.id
      WHERE pcm.file_url IS NOT NULL AND pcm.file_url != ''
    `);

    console.log(`[Migration] Found ${result.rows.length} chat files to migrate`);

    for (const row of result.rows) {
      try {
        const oldPath = path.join(__dirname, '../../', row.file_url);

        try {
          await fs.access(oldPath);
        } catch {
          console.warn(`[Migration] Chat file not found: ${oldPath}`);
          continue;
        }

        const filePathInfo = fileOrganization.getChatFilePath(
          row.project_id, row.message_id, row.original_filename, row.user_id
        );

        const moved = await fileOrganization.moveFileToOrganizedLocation(oldPath, filePathInfo.absolutePath);

        if (moved) {
          await pool.query(
            'UPDATE project_chat_messages SET file_url = $1 WHERE id = $2',
            [`/${filePathInfo.relativePath}`, row.message_id]
          );
          console.log(`[Migration] Migrated chat file: ${row.message_id}`);
        } else {
          console.error(`[Migration] Failed to move chat file: ${row.message_id}`);
        }
      } catch (error) {
        console.error(`[Migration] Error migrating chat file ${row.message_id}:`, error);
      }
    }

    console.log('[Migration] Chat files migration completed');
  }

  async migrateTaskAttachments() {
    console.log('[Migration] Migrating task attachments...');

    const result = await pool.query(`
      SELECT
        ta.id as attachment_id,
        ta.url,
        ta.original_name,
        ta.user_id,
        t.id as task_id,
        s.id as section_id,
        s.project_id
      FROM task_attachments ta
      JOIN tasks t ON ta.task_id = t.id
      JOIN sections s ON t.section_id = s.id
      WHERE ta.url IS NOT NULL AND ta.url != ''
    `);

    console.log(`[Migration] Found ${result.rows.length} task attachments to migrate`);

    for (const row of result.rows) {
      try {
        const oldPath = path.join(__dirname, '../../', row.url);

        try {
          await fs.access(oldPath);
        } catch {
          console.warn(`[Migration] Task attachment not found: ${oldPath}`);
          continue;
        }

        const filePathInfo = fileOrganization.getTaskAttachmentPath(
          row.project_id, row.section_id, row.task_id,
          row.attachment_id, row.original_name, row.user_id
        );

        const moved = await fileOrganization.moveFileToOrganizedLocation(oldPath, filePathInfo.absolutePath);

        if (moved) {
          await pool.query(
            'UPDATE task_attachments SET url = $1 WHERE id = $2',
            [`/${filePathInfo.relativePath}`, row.attachment_id]
          );
          console.log(`[Migration] Migrated task attachment: ${row.attachment_id}`);
        } else {
          console.error(`[Migration] Failed to move task attachment: ${row.attachment_id}`);
        }
      } catch (error) {
        console.error(`[Migration] Error migrating task attachment ${row.attachment_id}:`, error);
      }
    }

    console.log('[Migration] Task attachments migration completed');
  }

  async migrateAvatars() {
    console.log('[Migration] Migrating avatars...');

    const result = await pool.query(`
      SELECT id, avatar
      FROM users
      WHERE avatar IS NOT NULL AND avatar != ''
        AND avatar != '/uploads/avatars/default-avatar.png'
    `);

    console.log(`[Migration] Found ${result.rows.length} avatars to migrate`);

    for (const row of result.rows) {
      try {
        const oldPath = path.join(__dirname, '../../', row.avatar);

        try {
          await fs.access(oldPath);
        } catch {
          console.warn(`[Migration] Avatar not found: ${oldPath}`);
          continue;
        }

        const originalName = path.basename(row.avatar);
        const filePathInfo = fileOrganization.getAvatarPath(row.id, originalName);

        const moved = await fileOrganization.moveFileToOrganizedLocation(oldPath, filePathInfo.absolutePath);

        if (moved) {
          await pool.query(
            'UPDATE users SET avatar = $1 WHERE id = $2',
            [`/${filePathInfo.relativePath}`, row.id]
          );
          console.log(`[Migration] Migrated avatar: ${row.id}`);
        } else {
          console.error(`[Migration] Failed to move avatar: ${row.id}`);
        }
      } catch (error) {
        console.error(`[Migration] Error migrating avatar ${row.id}:`, error);
      }
    }

    console.log('[Migration] Avatars migration completed');
  }

  async cleanupOrphanedFiles() {
    console.log('[Migration] Cleaning up orphaned files...');
    await fileOrganization.cleanupOrphanedFiles();
    console.log('[Migration] Orphaned files cleanup completed');
  }

  async getMigrationStats() {
    const stats = await fileOrganization.getStorageStats();
    console.log('[Migration] Storage statistics:', stats);
    return stats;
  }

  async runFullMigration() {
    console.log('[Migration] Starting full file structure migration...');

    await this.initializeStructure();
    await this.migrateChatFiles();
    await this.migrateTaskAttachments();
    await this.migrateAvatars();
    await this.cleanupOrphanedFiles();
    const stats = await this.getMigrationStats();

    console.log('[Migration] Full migration completed successfully!');
    console.log('[Migration] Final storage statistics:', stats);
  }
}

module.exports = FileStructureMigration;

// Run migration if this file is executed directly
if (require.main === module) {
  const migration = new FileStructureMigration();
  migration.runFullMigration()
    .then(() => {
      console.log('[Migration] Migration script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('[Migration] Migration script failed:', error);
      process.exit(1);
    });
}
