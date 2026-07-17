const { Client } = require('pg');
require('dotenv').config();

async function testCurrentState() {
  const client = new Client({
    host: process.env.PGHOST,
    port: process.env.PGPORT,
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    const userId = '0f8f1946-d062-46df-84c4-d670145731bf'; // fahim's user ID

    console.log('\n=== Current State Analysis ===');
    
    // Check all projects
    const allProjects = await client.query('SELECT * FROM projects');
    console.log('All projects:', allProjects.rows.map(p => ({ id: p.id, name: p.name })));

    // Check all project chats
    const allChats = await client.query('SELECT * FROM project_chats');
    console.log('All project chats:', allChats.rows.map(c => ({ id: c.id, project_id: c.project_id })));

    // Check fahim's project memberships
    const projectMemberships = await client.query(
      'SELECT * FROM project_memberships WHERE user_id = $1',
      [userId]
    );
    console.log('Fahim project memberships:', projectMemberships.rows);

    // Check fahim's section memberships
    const sectionMemberships = await client.query(
      'SELECT sm.*, s.project_id FROM section_memberships sm JOIN sections s ON sm.section_id = s.id WHERE sm.user_id = $1',
      [userId]
    );
    console.log('Fahim section memberships:', sectionMemberships.rows);

    // Check fahim's chat memberships
    const chatMemberships = await client.query(
      'SELECT * FROM project_chat_members WHERE user_id = $1',
      [userId]
    );
    console.log('Fahim chat memberships:', chatMemberships.rows);

    // Test the exact query used in Socket.IO
    console.log('\n=== Testing Socket.IO Query ===');
    const socketQuery = `
      SELECT DISTINCT pc.project_id, pc.id as chat_id 
      FROM project_chats pc
      WHERE EXISTS (
        -- Check if user is a project chat member
        SELECT 1 FROM project_chat_members pcm 
        WHERE pcm.chat_id = pc.id AND pcm.user_id = $1 AND pcm.is_active = true
      ) OR EXISTS (
        -- Check if user is a project admin
        SELECT 1 FROM project_memberships pm 
        WHERE pm.project_id = pc.project_id AND pm.user_id = $1 AND pm.role = 'project_admin'
      ) OR EXISTS (
        -- Check if user has section membership in this project
        SELECT 1 FROM section_memberships sm
        JOIN sections s ON sm.section_id = s.id
        WHERE s.project_id = pc.project_id AND sm.user_id = $1
      )
    `;
    
    const socketResult = await client.query(socketQuery, [userId]);
    console.log('Socket.IO query result for fahim:', socketResult.rows);

    // Test each part of the query separately
    console.log('\n=== Testing Query Parts ===');
    
    // Part 1: Project chat members
    const chatMemberResult = await client.query(
      'SELECT 1 FROM project_chat_members pcm WHERE pcm.chat_id = $1 AND pcm.user_id = $2 AND pcm.is_active = true',
      ['871a671f-02e4-42a3-8cad-50058fc7d5a0', userId] // chat_id for project 9c5ae91b-2bab-4b70-b7ef-30c45768d33d
    );
    console.log('Chat member check:', chatMemberResult.rows.length > 0);

    // Part 2: Project admin
    const projectAdminResult = await client.query(
      'SELECT 1 FROM project_memberships pm WHERE pm.project_id = $1 AND pm.user_id = $2 AND pm.role = $3',
      ['9c5ae91b-2bab-4b70-b7ef-30c45768d33d', userId, 'project_admin']
    );
    console.log('Project admin check:', projectAdminResult.rows.length > 0);

    // Part 3: Section membership
    const sectionMemberResult = await client.query(
      'SELECT 1 FROM section_memberships sm JOIN sections s ON sm.section_id = s.id WHERE s.project_id = $1 AND sm.user_id = $2',
      ['9c5ae91b-2bab-4b70-b7ef-30c45768d33d', userId]
    );
    console.log('Section member check:', sectionMemberResult.rows.length > 0);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

testCurrentState(); 