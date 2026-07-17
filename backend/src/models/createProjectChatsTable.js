require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
});

async function createProjectChatsTable() {
  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chats (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (err) {
    console.error('Error creating project_chats table:', err);
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createProjectChatsTable();
}

module.exports = createProjectChatsTable; 