require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

async function createProjectChatAuditLogTable() {
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_audit_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID NOT NULL REFERENCES project_chats(id) ON DELETE CASCADE,
        action VARCHAR(64) NOT NULL,
        actor_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
        target_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        details JSONB
      );
    `);
  } catch (err) {
    console.error('Error creating project_chat_audit_log table:', err);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createProjectChatAuditLogTable();
}

module.exports = createProjectChatAuditLogTable; 