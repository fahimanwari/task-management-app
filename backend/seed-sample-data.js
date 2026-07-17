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

async function seedSampleData() {
  try {
    console.log('🌱 Seeding sample data...');
    await client.connect();
    
    // Get the super admin user ID
    const adminResult = await client.query('SELECT id FROM users WHERE username = $1', ['su-admin']);
    if (adminResult.rows.length === 0) {
      console.log('❌ Super admin user not found. Please run init-db.js first.');
      return;
    }
    const adminId = adminResult.rows[0].id;
    console.log('✅ Found super admin user:', adminId);
    
    // Create sample projects
    console.log('📋 Creating sample projects...');
    const project1 = await client.query(`
      INSERT INTO projects (name, description, created_by, status)
      VALUES ($1, $2, $3, $4) RETURNING id
    `, ['Sample Project 1', 'This is a sample project for testing', adminId, 'active']);
    
    const project2 = await client.query(`
      INSERT INTO projects (name, description, created_by, status)
      VALUES ($1, $2, $3, $4) RETURNING id
    `, ['Sample Project 2', 'Another sample project for demonstration', adminId, 'active']);
    
    console.log('✅ Created 2 sample projects');
    
    // Create sample sections
    console.log('📁 Creating sample sections...');
    const section1 = await client.query(`
      INSERT INTO sections (name, description, project_id, created_by, status)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, ['Development', 'Development tasks and features', project1.rows[0].id, adminId, 'active']);
    
    const section2 = await client.query(`
      INSERT INTO sections (name, description, project_id, created_by, status)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, ['Testing', 'Testing and quality assurance', project1.rows[0].id, adminId, 'active']);
    
    const section3 = await client.query(`
      INSERT INTO sections (name, description, project_id, created_by, status)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, ['Documentation', 'Documentation and guides', project2.rows[0].id, adminId, 'active']);
    
    console.log('✅ Created 3 sample sections');
    
    // Create sample tasks
    console.log('📝 Creating sample tasks...');
    const tasks = [
      {
        title: 'Implement user authentication',
        description: 'Add JWT-based authentication system',
        section_id: section1.rows[0].id,
        status: 'in_progress',
        priority: 'high',
        assigned_to: adminId
      },
      {
        title: 'Design database schema',
        description: 'Create comprehensive database design',
        section_id: section1.rows[0].id,
        status: 'done',
        priority: 'medium',
        assigned_to: adminId
      },
      {
        title: 'Write unit tests',
        description: 'Create comprehensive test suite',
        section_id: section2.rows[0].id,
        status: 'todo',
        priority: 'medium',
        assigned_to: adminId
      },
      {
        title: 'Create API documentation',
        description: 'Document all API endpoints',
        section_id: section3.rows[0].id,
        status: 'todo',
        priority: 'low',
        assigned_to: adminId
      },
      {
        title: 'Setup CI/CD pipeline',
        description: 'Configure continuous integration',
        section_id: section1.rows[0].id,
        status: 'in_progress',
        priority: 'high',
        assigned_to: adminId
      }
    ];
    
    for (const task of tasks) {
      await client.query(`
        INSERT INTO tasks (title, description, section_id, status, priority, assigned_to, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [task.title, task.description, task.section_id, task.status, task.priority, task.assigned_to, adminId]);
    }
    
    console.log('✅ Created 5 sample tasks');
    
    // Create project memberships
    console.log('👥 Creating project memberships...');
    await client.query(`
      INSERT INTO project_memberships (project_id, user_id, role, created_by)
      VALUES ($1, $2, $3, $4)
    `, [project1.rows[0].id, adminId, 'project_admin', adminId]);
    
    await client.query(`
      INSERT INTO project_memberships (project_id, user_id, role, created_by)
      VALUES ($1, $2, $3, $4)
    `, [project2.rows[0].id, adminId, 'project_admin', adminId]);
    
    console.log('✅ Created project memberships');
    
    // Create section memberships
    console.log('🔐 Creating section memberships...');
    await client.query(`
      INSERT INTO section_memberships (section_id, user_id, access_level, created_by)
      VALUES ($1, $2, $3, $4)
    `, [section1.rows[0].id, adminId, 'admin', adminId]);
    
    await client.query(`
      INSERT INTO section_memberships (section_id, user_id, access_level, created_by)
      VALUES ($1, $2, $3, $4)
    `, [section2.rows[0].id, adminId, 'admin', adminId]);
    
    await client.query(`
      INSERT INTO section_memberships (section_id, user_id, access_level, created_by)
      VALUES ($1, $2, $3, $4)
    `, [section3.rows[0].id, adminId, 'admin', adminId]);
    
    console.log('✅ Created section memberships');
    
    // Create project chats
    console.log('💬 Creating project chats...');
    const chat1 = await client.query(`
      INSERT INTO project_chats (project_id)
      VALUES ($1) RETURNING id
    `, [project1.rows[0].id]);
    
    const chat2 = await client.query(`
      INSERT INTO project_chats (project_id)
      VALUES ($1) RETURNING id
    `, [project2.rows[0].id]);
    
    console.log('✅ Created project chats');
    
    // Add admin to chat memberships
    console.log('👤 Adding admin to chat memberships...');
    await client.query(`
      INSERT INTO project_chat_members (chat_id, user_id, added_by)
      VALUES ($1, $2, $3)
    `, [chat1.rows[0].id, adminId, adminId]);
    
    await client.query(`
      INSERT INTO project_chat_members (chat_id, user_id, added_by)
      VALUES ($1, $2, $3)
    `, [chat2.rows[0].id, adminId, adminId]);
    
    console.log('✅ Added admin to chat memberships');
    
    // Add some sample chat messages
    console.log('💬 Adding sample chat messages...');
    const messages = [
      {
        chat_id: chat1.rows[0].id,
        content: 'Welcome to Sample Project 1! 🚀',
        user_id: adminId
      },
      {
        chat_id: chat1.rows[0].id,
        content: 'Let\'s start working on the authentication system.',
        user_id: adminId
      },
      {
        chat_id: chat2.rows[0].id,
        content: 'Welcome to Sample Project 2! 📚',
        user_id: adminId
      }
    ];
    
    for (const message of messages) {
      await client.query(`
        INSERT INTO project_chat_messages (chat_id, user_id, content)
        VALUES ($1, $2, $3)
      `, [message.chat_id, message.user_id, message.content]);
    }
    
    console.log('✅ Added sample chat messages');
    
    // Verify the data
    console.log('🔍 Verifying sample data...');
    const projectCount = await client.query('SELECT COUNT(*) FROM projects');
    const sectionCount = await client.query('SELECT COUNT(*) FROM sections');
    const taskCount = await client.query('SELECT COUNT(*) FROM tasks');
    const membershipCount = await client.query('SELECT COUNT(*) FROM project_memberships');
    
    console.log('📊 Sample data summary:');
    console.log(`   Projects: ${projectCount.rows[0].count}`);
    console.log(`   Sections: ${sectionCount.rows[0].count}`);
    console.log(`   Tasks: ${taskCount.rows[0].count}`);
    console.log(`   Memberships: ${membershipCount.rows[0].count}`);
    
    console.log('🎉 Sample data seeding completed successfully!');
    console.log('');
    console.log('🌐 You can now:');
    console.log('   1. Refresh your dashboard at http://localhost:5173');
    console.log('   2. Login with su-admin / 12345');
    console.log('   3. See projects, sections, and tasks');
    console.log('   4. Test the chat functionality');
    
  } catch (err) {
    console.error('❌ Error seeding sample data:', err.message);
    throw err;
  } finally {
    await client.end();
  }
}

// Run the seeding
seedSampleData()
  .then(() => {
    console.log('🚀 Sample data is ready!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('💥 Sample data seeding failed:', err);
    process.exit(1);
  }); 