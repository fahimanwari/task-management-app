const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
require('dotenv').config();
const { Client } = require('pg');
const User = require('./User');
const bcrypt = require('bcrypt');

const client = new Client({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  port: process.env.PGPORT,
  host: process.env.PGHOST,
});

async function createSuperAdmin() {
  try {
    // Check if super admin already exists by username
    const existing = await User.findOne({ where: { username: SUPER_ADMIN_USERNAME } });
    if (existing) {
      return;
    }
    // Hash the password
    const hashedPassword = await bcrypt.hash('12345', 10);
    // Create user with Sequelize
    await User.create({
      username: SUPER_ADMIN_USERNAME,
      password: hashedPassword,
      email: 'superadmin@example.com',
      employee_id: 'SA-001',
      job_description: 'System Super Admin',
      created_at: new Date(),
      updated_at: new Date(),
    });
  } catch (err) {
    console.error('Error creating Super Admin:', err.message);
  }
}

createSuperAdmin(); 