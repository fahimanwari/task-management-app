require('dotenv').config();
const { Client } = require('pg');
const bcrypt = require('bcrypt');

const client = new Client({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  port: process.env.PGPORT,
  host: process.env.PGHOST,
});

async function initializeDatabase() {
  try {
    console.log('🔧 Initializing database...');
    await client.connect();
    
    // Create users table
    console.log('📋 Creating users table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        employee_id VARCHAR(50) UNIQUE,
        job_description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        reset_password_token VARCHAR(255),
        reset_password_expires TIMESTAMP
      );
    `);
    
    // Create projects table
    console.log('📋 Creating projects table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'active',
        archived BOOLEAN DEFAULT false
      );
    `);
    
    // Create sections table
    console.log('📋 Creating sections table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS sections (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'active',
        archived BOOLEAN DEFAULT false
      );
    `);
    
    // Create project_memberships table
    console.log('📋 Creating project_memberships table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_memberships (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(50) NOT NULL DEFAULT 'read_only',
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(project_id, user_id)
      );
    `);
    
    // Create section_memberships table
    console.log('📋 Creating section_memberships table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS section_memberships (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(50) NOT NULL DEFAULT 'read_only',
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(section_id, user_id)
      );
    `);
    
    // Create tasks table
    console.log('📋 Creating tasks table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
        assigned_to UUID REFERENCES users(id),
        created_by UUID REFERENCES users(id),
        status VARCHAR(50) DEFAULT 'todo',
        priority VARCHAR(20) DEFAULT 'medium',
        due_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        archived BOOLEAN DEFAULT false
      );
    `);
    
    // Create task_comments table
    console.log('📋 Creating task_comments table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS task_comments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id),
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create task_attachments table
    console.log('📋 Creating task_attachments table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS task_attachments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id),
        filename VARCHAR(255) NOT NULL,
        original_filename VARCHAR(255) NOT NULL,
        file_url VARCHAR(500) NOT NULL,
        file_size INTEGER,
        mime_type VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create task_activities table
    console.log('📋 Creating task_activities table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS task_activities (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(50) NOT NULL,
        details JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create audit_logs table
    console.log('📋 Creating audit_logs table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id),
        action VARCHAR(100) NOT NULL,
        table_name VARCHAR(50),
        record_id UUID,
        old_values JSONB,
        new_values JSONB,
        ip_address INET,
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create project_chats table
    console.log('📋 Creating project_chats table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chats (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create project_chat_members table
    console.log('📋 Creating project_chat_members table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_members (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID REFERENCES project_chats(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        added_by UUID REFERENCES users(id),
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        removed_at TIMESTAMP,
        is_active BOOLEAN DEFAULT true,
        UNIQUE(chat_id, user_id)
      );
    `);
    
    // Create project_chat_messages table
    console.log('📋 Creating project_chat_messages table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID REFERENCES project_chats(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id),
        content TEXT NOT NULL,
        type VARCHAR(20) DEFAULT 'text',
        file_url VARCHAR(500),
        reply_to UUID REFERENCES project_chat_messages(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        edited_at TIMESTAMP,
        deleted_at TIMESTAMP
      );
    `);
    
    // Create project_chat_pins table
    console.log('📋 Creating project_chat_pins table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_pins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID REFERENCES project_chats(id) ON DELETE CASCADE,
        message_id UUID REFERENCES project_chat_messages(id) ON DELETE CASCADE,
        pinned_by UUID REFERENCES users(id),
        pinned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create project_chat_audit_log table
    console.log('📋 Creating project_chat_audit_log table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS project_chat_audit_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        chat_id UUID REFERENCES project_chats(id) ON DELETE CASCADE,
        action VARCHAR(100) NOT NULL,
        actor_id UUID REFERENCES users(id),
        target_user_id UUID REFERENCES users(id),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        details JSONB
      );
    `);
    
    // Check if super admin exists
    console.log('👤 Checking for super admin...');
    const existingAdmin = await client.query('SELECT id FROM users WHERE username = $1', ['su-admin']);
    
    if (existingAdmin.rows.length === 0) {
      console.log('👤 Creating super admin user...');
      const hashedPassword = await bcrypt.hash('12345', 10);
      await client.query(`
        INSERT INTO users (username, password, email, employee_id, job_description)
        VALUES ($1, $2, $3, $4, $5)
      `, ['su-admin', hashedPassword, 'superadmin@example.com', 'SA-001', 'System Super Admin']);
      console.log('✅ Super admin created successfully');
    } else {
      console.log('✅ Super admin already exists');
    }
    
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (err) {
    console.error('❌ Error initializing database:', err.message);
    throw err;
  } finally {
    await client.end();
  }
}

// Run the initialization
initializeDatabase()
  .then(() => {
    console.log('🚀 Database is ready!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('💥 Database initialization failed:', err);
    process.exit(1);
  }); 