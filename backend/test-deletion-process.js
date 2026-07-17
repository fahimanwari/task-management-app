const { Client } = require('pg');
const { deleteTaskFiles, deleteSectionFiles, deleteProjectFiles } = require('./src/utils/fileCleanup');
require('dotenv').config();

async function testDeletionProcess() {
  console.log('🧪 Testing Deletion Process...\n');
  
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

    // Test 7: Test task deletion (if tasks exist)
    if (tasksResult.rows.length > 0) {
      const testTask = tasksResult.rows[0];
      console.log(`🧪 Testing task deletion for: ${testTask.title} (ID: ${testTask.id})`);
      
      try {
        const deletedCount = await deleteTaskFiles(testTask.id, client);
        console.log(`  - Would delete ${deletedCount} files for task: ${testTask.title}`);
      } catch (error) {
        console.log(`  - Error during task deletion test: ${error.message}`);
      }
      console.log('');
    }

    // Test 8: Test section deletion (if sections exist)
    if (sectionsResult.rows.length > 0) {
      const testSection = sectionsResult.rows[0];
      console.log(`🧪 Testing section deletion for: ${testSection.name} (ID: ${testSection.id})`);
      
      try {
        const deletedCount = await deleteSectionFiles(testSection.id, client);
        console.log(`  - Would delete ${deletedCount} files for section: ${testSection.name}`);
      } catch (error) {
        console.log(`  - Error during section deletion test: ${error.message}`);
      }
      console.log('');
    }

    // Test 9: Test project deletion (if projects exist)
    if (projectsResult.rows.length > 0) {
      const testProject = projectsResult.rows[0];
      console.log(`🧪 Testing project deletion for: ${testProject.name} (ID: ${testProject.id})`);
      
      try {
        const deletedCount = await deleteProjectFiles(testProject.id, client);
        console.log(`  - Would delete ${deletedCount} files for project: ${testProject.name}`);
      } catch (error) {
        console.log(`  - Error during project deletion test: ${error.message}`);
      }
      console.log('');
    }

    console.log('✅ Deletion process test completed successfully!');

  } catch (error) {
    console.error('❌ Error during deletion process test:', error);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  testDeletionProcess().catch(console.error);
}

module.exports = { testDeletionProcess }; 