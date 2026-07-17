require('dotenv').config({ path: __dirname + '/../../.env' });

// Debug log for PGPASSWORD
console.log('[DEBUG] process.env.PGPASSWORD:', process.env.PGPASSWORD, 'type:', typeof process.env.PGPASSWORD);

const { Client } = require('pg');

const client = new Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

async function initializeChatData() {
  try {
    await client.connect();
    console.log('Connected to database');

    // Get all projects
    const projectsRes = await client.query('SELECT id FROM projects');
    const projects = projectsRes.rows;
    console.log(`Found ${projects.length} projects`);

    // For each project, create chat and add users who have section access
    for (const project of projects) {
      console.log(`Processing project ${project.id}`);
      
      // Check if chat already exists for this project
      const existingChatRes = await client.query(
        'SELECT id FROM project_chats WHERE project_id = $1',
        [project.id]
      );
      
      let chatId;
      if (existingChatRes.rows.length > 0) {
        chatId = existingChatRes.rows[0].id;
        console.log(`Chat already exists for project ${project.id}: ${chatId}`);
      } else {
        // Create project chat
        const chatRes = await client.query(
          'INSERT INTO project_chats (id, project_id, created_at) VALUES (gen_random_uuid(), $1, NOW()) RETURNING id',
          [project.id]
        );
        chatId = chatRes.rows[0].id;
        console.log(`Created chat ${chatId} for project ${project.id}`);
      }

      // Get users who have access to any section of this project
      const usersWithAccessRes = await client.query(`
        SELECT DISTINCT sm.user_id 
        FROM section_memberships sm
        JOIN sections s ON sm.section_id = s.id
        WHERE s.project_id = $1 AND sm.user_id IS NOT NULL
      `, [project.id]);
      
      const usersWithAccess = usersWithAccessRes.rows;
      console.log(`Found ${usersWithAccess.length} users with section access to project ${project.id}`);

      // Add these users as chat members (if not already members)
      for (const user of usersWithAccess) {
        const existingMemberRes = await client.query(
          'SELECT id FROM project_chat_members WHERE chat_id = $1 AND user_id = $2',
          [chatId, user.user_id]
        );
        
        if (existingMemberRes.rows.length === 0) {
          await client.query(
            'INSERT INTO project_chat_members (id, chat_id, user_id, added_by, added_at, is_active) VALUES (gen_random_uuid(), $1, $2, $2, NOW(), true)',
            [chatId, user.user_id]
          );
          console.log(`Added user ${user.user_id} to chat ${chatId}`);
        } else {
          console.log(`User ${user.user_id} already member of chat ${chatId}`);
        }
      }
    }

    console.log('Chat data initialization completed successfully');
  } catch (err) {
    console.error('Error initializing chat data:', err);
  } finally {
    await client.end();
  }
}

initializeChatData(); 