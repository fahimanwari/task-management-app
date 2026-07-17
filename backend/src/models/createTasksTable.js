const { Client } = require('pg');
require('dotenv').config({ path: __dirname + '/../../.env' });

const createTasksTable = `
  CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL CHECK (length(title) >= 3),
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
    priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    deadline TIMESTAMP,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

const createTasksIndexes = `
  CREATE INDEX IF NOT EXISTS idx_tasks_section_id ON tasks(section_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
  CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
  CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(deadline);
  CREATE INDEX IF NOT EXISTS idx_tasks_order_index ON tasks(order_index);
`;

async function createTasksTableMigration() {
  const client = new Client({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: process.env.PGPORT,
    host: process.env.PGHOST,
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL database');

    // Create tasks table
    await client.query(createTasksTable);
    console.log('✅ Tasks table created successfully');

    // Create indexes
    await client.query(createTasksIndexes);
    console.log('✅ Task indexes created successfully');

    // Verify table creation
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'tasks'
    `);

    if (result.rows.length > 0) {
      console.log('✅ Tasks table verification successful');
      
      // Show table structure
      const columns = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'tasks'
        ORDER BY ordinal_position
      `);
      
      console.log('\n📋 Tasks table structure:');
      columns.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? '(NOT NULL)' : ''} ${col.column_default ? `DEFAULT ${col.column_default}` : ''}`);
      });
    } else {
      console.log('❌ Tasks table verification failed');
    }

  } catch (error) {
    console.error('❌ Error creating tasks table:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  createTasksTableMigration()
    .then(() => {
      console.log('🎉 Tasks table migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Tasks table migration failed:', error);
      process.exit(1);
    });
}

module.exports = { createTasksTableMigration, createTasksTable, createTasksIndexes }; 