require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

async function createProjectChatMessagesTable() {
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID NOT NULL REFERENCES project_chats(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        edited_at TIMESTAMP WITH TIME ZONE,
        deleted_at TIMESTAMP WITH TIME ZONE,
        type VARCHAR(32) DEFAULT 'text',
        file_url VARCHAR(512),
        reply_to UUID REFERENCES project_chat_messages(id) ON DELETE SET NULL
      );
    `);
  } catch (err) {
    console.error('Error creating project_chat_messages table:', err);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createProjectChatMessagesTable();
}

module.exports = createProjectChatMessagesTable; 