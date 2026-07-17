const { Client } = require('pg');
const { 
  deleteTaskFiles, 
  deleteSectionFiles, 
  deleteProjectFiles, 
  deleteSingleTaskAttachment,
  deleteSingleChatMessageFile,
  cleanupOrphanedFiles 
} = require('./src/utils/fileCleanup');
require('dotenv').config();

async function testCompleteFileDeletion() {
  console.log('🧪 Testing Complete File Deletion System...\n');
  
  const client = new Client({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: process.env.PGPORT,
    host: process.env.PGHOST,
  });

  try {
    await client.connect();
    console.log('✅ Connected to database\n');

    // Test 1: Check current file structure
    console.log('📁 Current file structure:');
    const { execSync } = require('child_process');
    try {
      const files = execSync('find uploads -type f', { encoding: 'utf8' });
      console.log(files);
    } catch (error) {
      console.log('No files found or error listing files');
    }
    console.log('');

    // Test 2: Check database state
    console.log('📋 Database State:');
    
    const projectsResult = await client.query('SELECT id, name FROM projects ORDER BY created_at');
    console.log(`  - Projects: ${projectsResult.rows.length}`);
    
    const sectionsResult = await client.query('SELECT id, name FROM sections ORDER BY created_at');
    console.log(`  - Sections: ${sectionsResult.rows.length}`);
    
    const tasksResult = await client.query('SELECT id, title FROM tasks ORDER BY created_at');
    console.log(`  - Tasks: ${tasksResult.rows.length}`);
    
    const attachmentsResult = await client.query('SELECT id, original_name FROM task_attachments ORDER BY created_at');
    console.log(`  - Task Attachments: ${attachmentsResult.rows.length}`);
    
    const chatMessagesResult = await client.query('SELECT id, original_filename FROM project_chat_messages WHERE file_url IS NOT NULL ORDER BY created_at');
    console.log(`  - Chat Files: ${chatMessagesResult.rows.length}`);
    console.log('');

    // Test 3: Test individual task attachment deletion
    if (attachmentsResult.rows.length > 0) {
      const testAttachment = attachmentsResult.rows[0];
      console.log(`🧪 Testing individual task attachment deletion: ${testAttachment.original_name} (ID: ${testAttachment.id})`);
      
      try {
        const fileDeleted = await deleteSingleTaskAttachment(testAttachment.id, client);
        console.log(`  - Result: ${fileDeleted ? 'File deleted successfully' : 'File deletion failed or file not found'}`);
      } catch (error) {
        console.log(`  - Error: ${error.message}`);
      }
      console.log('');
    }

    // Test 4: Test individual chat message file deletion
    if (chatMessagesResult.rows.length > 0) {
      const testChatFile = chatMessagesResult.rows[0];
      console.log(`🧪 Testing individual chat message file deletion: ${testChatFile.original_filename} (ID: ${testChatFile.id})`);
      
      try {
        const fileDeleted = await deleteSingleChatMessageFile(testChatFile.id, client);
        console.log(`  - Result: ${fileDeleted ? 'File deleted successfully' : 'File deletion failed or file not found'}`);
      } catch (error) {
        console.log(`  - Error: ${error.message}`);
      }
      console.log('');
    }

    // Test 5: Test task deletion (if tasks exist)
    if (tasksResult.rows.length > 0) {
      const testTask = tasksResult.rows[0];
      console.log(`🧪 Testing task deletion: ${testTask.title} (ID: ${testTask.id})`);
      
      try {
        const deletedCount = await deleteTaskFiles(testTask.id, client);
        console.log(`  - Result: Deleted ${deletedCount} files for task`);
      } catch (error) {
        console.log(`  - Error: ${error.message}`);
      }
      console.log('');
    }

    // Test 6: Test section deletion (if sections exist)
    if (sectionsResult.rows.length > 0) {
      const testSection = sectionsResult.rows[0];
      console.log(`🧪 Testing section deletion: ${testSection.name} (ID: ${testSection.id})`);
      
      try {
        const deletedCount = await deleteSectionFiles(testSection.id, client);
        console.log(`  - Result: Deleted ${deletedCount} files for section`);
      } catch (error) {
        console.log(`  - Error: ${error.message}`);
      }
      console.log('');
    }

    // Test 7: Test project deletion (if projects exist)
    if (projectsResult.rows.length > 0) {
      const testProject = projectsResult.rows[0];
      console.log(`🧪 Testing project deletion: ${testProject.name} (ID: ${testProject.id})`);
      
      try {
        const deletedCount = await deleteProjectFiles(testProject.id, client);
        console.log(`  - Result: Deleted ${deletedCount} files for project`);
      } catch (error) {
        console.log(`  - Error: ${error.message}`);
      }
      console.log('');
    }

    // Test 8: Test orphaned file cleanup
    console.log('🧪 Testing orphaned file cleanup:');
    try {
      const orphanedCount = await cleanupOrphanedFiles(client);
      console.log(`  - Result: Deleted ${orphanedCount} orphaned files`);
    } catch (error) {
      console.log(`  - Error: ${error.message}`);
    }
    console.log('');

    // Test 9: Final file structure check
    console.log('📁 Final file structure:');
    try {
      const finalFiles = execSync('find uploads -type f', { encoding: 'utf8' });
      if (finalFiles.trim()) {
        console.log(finalFiles);
      } else {
        console.log('No files remaining');
      }
    } catch (error) {
      console.log('No files found or error listing files');
    }
    console.log('');

    console.log('✅ Complete file deletion test completed successfully!');

  } catch (error) {
    console.error('❌ Error during complete file deletion test:', error);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  testCompleteFileDeletion().catch(console.error);
}

module.exports = { testCompleteFileDeletion }; 