require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  port: process.env.PGPORT,
  host: process.env.PGHOST,
});

async function createProjectMembershipsTable() {
  try {
    await client.connect();
    
    // Create project_memberships table
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS project_memberships (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL DEFAULT 'project_admin' CHECK (role = 'project_admin'),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, project_id)
      );
    `;
    
    await client.query(createTableQuery);
    
    // Create index for better performance
    const createIndexQuery = `
      CREATE INDEX IF NOT EXISTS idx_project_memberships_user_id ON project_memberships(user_id);
      CREATE INDEX IF NOT EXISTS idx_project_memberships_project_id ON project_memberships(project_id);
    `;
    
    await client.query(createIndexQuery);
    
    console.log('✅ Project memberships table created successfully');
    
  } catch (error) {
    console.error('❌ Error creating project memberships table:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

createProjectMembershipsTable(); 