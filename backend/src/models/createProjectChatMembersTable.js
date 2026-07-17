require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

async function createProjectChatMembersTable() {
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_members (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID NOT NULL REFERENCES project_chats(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        added_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
        added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        removed_at TIMESTAMP WITH TIME ZONE,
        is_active BOOLEAN DEFAULT TRUE
      );
    `);
  } catch (err) {
    console.error('Error creating project_chat_members table:', err);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createProjectChatMembersTable();
}

module.exports = createProjectChatMembersTable; 