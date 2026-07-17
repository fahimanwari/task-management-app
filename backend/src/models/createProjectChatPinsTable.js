require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

async function createProjectChatPinsTable() {
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_pins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID NOT NULL REFERENCES project_chats(id) ON DELETE CASCADE,
        message_id UUID NOT NULL REFERENCES project_chat_messages(id) ON DELETE CASCADE,
        pinned_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
        pinned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (err) {
    console.error('Error creating project_chat_pins table:', err);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createProjectChatPinsTable();
}

module.exports = createProjectChatPinsTable; 