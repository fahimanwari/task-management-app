require('dotenv').config({ path: __dirname + '/../../.env' });
console.log('PGPASSWORD in script:', process.env.PGPASSWORD, typeof process.env.PGPASSWORD);
const { Client } = require('pg');

const client = new Client({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  port: process.env.PGPORT,
  host: process.env.PGHOST,
});

async function createSectionMembershipsTable() {
  try {
    await client.connect();
    
    // Create section_memberships table
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS section_memberships (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        section_id UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
        access_level VARCHAR(20) NOT NULL DEFAULT 'read_only' CHECK (access_level IN ('read_only', 'read_write')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, section_id)
      );
    `;
    
    await client.query(createTableQuery);
    
    // Create index for better performance
    const createIndexQuery = `
      CREATE INDEX IF NOT EXISTS idx_section_memberships_user_id ON section_memberships(user_id);
      CREATE INDEX IF NOT EXISTS idx_section_memberships_section_id ON section_memberships(section_id);
    `;
    
    await client.query(createIndexQuery);
    
    console.log('✅ Section memberships table created successfully');
    
  } catch (error) {
    console.error('❌ Error creating section memberships table:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

createSectionMembershipsTable(); 