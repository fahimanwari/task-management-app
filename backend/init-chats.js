const { Client } = require('pg');
require('dotenv').config();

async function initializeChats() {
  const client = new Client({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: process.env.PGPORT,
    host: process.env.PGHOST,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Get all projects
    const projectsResult = await client.query('SELECT id, name FROM projects');
    const projects = projectsResult.rows;
    console.log(`Found ${projects.length} projects`);

    // Get Super Admin user
    const superAdminResult = await client.query("SELECT id, username FROM users WHERE username = 'su-admin'");
    if (superAdminResult.rows.length === 0) {
      console.log('Super Admin user not found');
      return;
    }
    const superAdmin = superAdminResult.rows[0];
    console.log('Super Admin:', superAdmin);

    for (const project of projects) {
      console.log(`Processing project: ${project.name} (${project.id})`);

      // Check if chat already exists
      const chatResult = await client.query(
        'SELECT id FROM project_chats WHERE project_id = $1',
        [project.id]
      );

      let chatId;
      if (chatResult.rows.length === 0) {
        // Create chat
        const chatInsertResult = await client.query(
          'INSERT INTO project_chats (project_id, created_at) VALUES ($1, NOW()) RETURNING id',
          [project.id]
        );
        chatId = chatInsertResult.rows[0].id;
        console.log(`Created chat for project ${project.name}: ${chatId}`);
      } else {
        chatId = chatResult.rows[0].id;
        console.log(`Chat already exists for project ${project.name}: ${chatId}`);
      }

      // Check if Super Admin is already a member
      const memberResult = await client.query(
        'SELECT id FROM project_chat_members WHERE chat_id = $1 AND user_id = $2 AND is_active = true AND removed_at IS NULL',
        [chatId, superAdmin.id]
      );

      if (memberResult.rows.length === 0) {
        // Add Super Admin to chat
        await client.query(
          'INSERT INTO project_chat_members (chat_id, user_id, added_by, added_at, is_active) VALUES ($1, $2, $3, NOW(), true)',
          [chatId, superAdmin.id, superAdmin.id]
        );
        console.log(`Added Super Admin to chat for project ${project.name}`);
      } else {
        console.log(`Super Admin already member of chat for project ${project.name}`);
      }
    }

    console.log('Chat initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing chats:', error);
  } finally {
    await client.end();
  }
}

// Run the initialization
initializeChats(); 