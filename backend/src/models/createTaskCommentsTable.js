const { Client } = require('pg');
require('dotenv').config({ path: __dirname + '/../../.env' });

const createTaskCommentsTable = `
  CREATE TABLE IF NOT EXISTS task_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

async function createTaskCommentsTableMigration() {
  const client = new Client({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: process.env.PGPORT,
    host: process.env.PGHOST,
  });

  try {
    await client.connect();
    await client.query(createTaskCommentsTable);
    console.log('✅ task_comments table created successfully');
  } catch (error) {
    console.error('❌ Error creating task_comments table:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createTaskCommentsTableMigration()
    .then(() => {
      console.log('🎉 task_comments table migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 task_comments table migration failed:', error);
      process.exit(1);
    });
}

module.exports = { createTaskCommentsTableMigration, createTaskCommentsTable }; 