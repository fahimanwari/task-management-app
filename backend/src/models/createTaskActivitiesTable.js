const { Client } = require('pg');
require('dotenv').config({ path: __dirname + '/../../.env' });

const createTaskActivitiesTable = `
  CREATE TABLE IF NOT EXISTS task_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    action VARCHAR(255) NOT NULL,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

async function createTaskActivitiesTableMigration() {
  const client = new Client({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: process.env.PGPORT,
    host: process.env.PGHOST,
  });

  try {
    await client.connect();
    await client.query(createTaskActivitiesTable);
    console.log('✅ task_activities table created successfully');
  } catch (error) {
    console.error('❌ Error creating task_activities table:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  createTaskActivitiesTableMigration()
    .then(() => {
      console.log('🎉 task_activities table migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 task_activities table migration failed:', error);
      process.exit(1);
    });
}

module.exports = { createTaskActivitiesTableMigration, createTaskActivitiesTable }; 