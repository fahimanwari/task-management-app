const { Client } = require('pg');
require('dotenv').config({ path: __dirname + '/../../.env' });

const createTaskAttachmentsTable = `
  CREATE TABLE IF NOT EXISTS task_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    filename VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

async function createTaskAttachmentsTableMigration() {
  const client = new Client({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: process.env.PGPORT,
    host: process.env.PGHOST,
  });

  try {
    await client.connect();
    await client.query(createTaskAttachmentsTable);
    console.log('✅ task_attachments table created successfully');
  } catch (error) {
    console.error('❌ Error creating task_attachments table:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createTaskAttachmentsTableMigration()
    .then(() => {
      console.log('🎉 task_attachments table migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 task_attachments table migration failed:', error);
      process.exit(1);
    });
}

module.exports = { createTaskAttachmentsTableMigration, createTaskAttachmentsTable }; 