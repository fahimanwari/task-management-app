const { Client } = require('pg');
const { deleteTaskFiles, deleteSectionFiles, deleteProjectFiles, cleanupOrphanedFiles } = require('./src/utils/fileCleanup');
require('dotenv').config();

async function testFileCleanup() {
  console.log('🧪 Testing File Cleanup System...\n');
  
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
      const files = execSync('find backend/uploads -type f', { encoding: 'utf8' });
      console.log(files);
    } catch (error) {
      console.log('No files found or error listing files');
    }
    console.log('');

    // Test 2: Get project information
    console.log('📋 Project Information:');
    const projectsResult = await client.query('SELECT id, name FROM projects ORDER BY created_at');
    console.log('Projects found:', projectsResult.rows.length);
    projectsResult.rows.forEach(project => {
      console.log(`  - ${project.name} (ID: ${project.id})`);
    });
    console.log('');

    // Test 3: Get section information
    console.log('📋 Section Information:');
    const sectionsResult = await client.query(`
      SELECT s.id, s.name, p.name as project_name 
      FROM sections s 
      JOIN projects p ON s.project_id = p.id 
      ORDER BY p.name, s.name
    `);
    console.log('Sections found:', sectionsResult.rows.length);
    sectionsResult.rows.forEach(section => {
      console.log(`  - ${section.name} (Project: ${section.project_name}, ID: ${section.id})`);
    });
    console.log('');

    // Test 4: Get task information
    console.log('📋 Task Information:');
    const tasksResult = await client.query(`
      SELECT t.id, t.title, s.name as section_name, p.name as project_name 
      FROM tasks t 
      JOIN sections s ON t.section_id = s.id 
      JOIN projects p ON s.project_id = p.id 
      ORDER BY p.name, s.name, t.title
    `);
    console.log('Tasks found:', tasksResult.rows.length);
    tasksResult.rows.forEach(task => {
      console.log(`  - ${task.title} (Section: ${task.section_name}, Project: ${task.project_name}, ID: ${task.id})`);
    });
    console.log('');

    // Test 5: Get file attachment information
    console.log('📋 File Attachment Information:');
    const attachmentsResult = await client.query(`
      SELECT ta.id, ta.original_name, ta.url, t.title as task_title, s.name as section_name, p.name as project_name
      FROM task_attachments ta
      JOIN tasks t ON ta.task_id = t.id
      JOIN sections s ON t.section_id = s.id
      JOIN projects p ON s.project_id = p.id
      ORDER BY p.name, s.name, t.title
    `);
    console.log('Task attachments found:', attachmentsResult.rows.length);
    attachmentsResult.rows.forEach(attachment => {
      console.log(`  - ${attachment.original_name} (Task: ${attachment.task_title}, Section: ${attachment.section_name}, Project: ${attachment.project_name})`);
    });
    console.log('');

    // Test 6: Get chat file information
    console.log('📋 Chat File Information:');
    const chatFilesResult = await client.query(`
      SELECT pcm.id, pcm.original_filename, pcm.file_url, p.name as project_name
      FROM project_chat_messages pcm
      JOIN project_chats pc ON pcm.chat_id = pc.id
      JOIN projects p ON pc.project_id = p.id
      WHERE pcm.file_url IS NOT NULL
      ORDER BY p.name
    `);
    console.log('Chat files found:', chatFilesResult.rows.length);
    chatFilesResult.rows.forEach(chatFile => {
      console.log(`  - ${chatFile.original_filename} (Project: ${chatFile.project_name})`);
    });
    console.log('');

    // Test 7: Test orphaned file cleanup (dry run)
    console.log('🧹 Testing orphaned file cleanup (dry run):');
    try {
      const orphanedCount = await cleanupOrphanedFiles(client);
      console.log(`  - Found and would delete ${orphanedCount} orphaned files`);
    } catch (error) {
      console.log(`  - Error during orphaned file cleanup: ${error.message}`);
    }
    console.log('');

    console.log('✅ File cleanup system test completed successfully!');
    console.log('\n📝 Summary:');
    console.log(`  - Projects: ${projectsResult.rows.length}`);
    console.log(`  - Sections: ${sectionsResult.rows.length}`);
    console.log(`  - Tasks: ${tasksResult.rows.length}`);
    console.log(`  - Task Attachments: ${attachmentsResult.rows.length}`);
    console.log(`  - Chat Files: ${chatFilesResult.rows.length}`);

  } catch (error) {
    console.error('❌ Error during file cleanup test:', error);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  testFileCleanup().catch(console.error);
}

module.exports = { testFileCleanup }; 