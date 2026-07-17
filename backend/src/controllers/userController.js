const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../utils/superAdmin');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { Op } = require('sequelize');

// BUGFIX: Reserved usernames that cannot be registered or changed to
const RESERVED_USERNAMES = [SUPER_ADMIN_USERNAME];

exports.createUser = async (req, res) => {
  const { username, password, email, employee_id, job_description } = req.body;
  // Only require username, password, and employee_id
  if (!username || !password || !employee_id) {
    return res.status(400).json({ message: 'Username, password, and employee ID are required.' });
  }
  // BUGFIX: Block reserved usernames
  if (RESERVED_USERNAMES.includes(username)) {
    return res.status(400).json({ message: 'این نام کاربری رزرو شده است و قابل استفاده نیست.' });
  }
  
  // Strong password validation
  const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
  if (!strongPassword.test(password)) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    });
  }
  
  // Employee ID format validation (optional - can be customized)
  const employeeIdPattern = /^[A-Z]{2,3}-\d{3,6}$/;
  if (!employeeIdPattern.test(employee_id)) {
    return res.status(400).json({
      message: 'Employee ID must be in format: XX-XXX or XXX-XXXXXX (e.g., EMP-001, HR-123456)'
    });
  }
  
  try {
    // Check for unique username/email/employee_id
    const existing = await User.findOne({
      where: {
        [Op.or]: [
          { username },
          { email },
          { employee_id }
        ]
      }
    });
    if (existing) {
      const conflicts = [];
      if (existing.username === username) conflicts.push('username');
      if (existing.email === email) conflicts.push('email');
      if (existing.employee_id === employee_id) conflicts.push('employee ID');
      return res.status(409).json({ message: `${conflicts.join(', ')} already exists.` });
    }
    
    // Hash password
    const hashedPassword = await require('bcrypt').hash(password, 10);
    // Create user with only required fields; optional fields default to null/empty
    const newUser = await User.create({
      username,
      password: hashedPassword,
      email: email || null,
      employee_id,
      job_description: job_description || null,
      // All other fields are left as null/empty by default
      created_at: new Date(),
      updated_at: new Date(),
    });
    res.status(201).json({ message: 'User created successfully.' });
  } catch (err) {
    console.error('[createUser] Server error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.changePassword = async (req, res) => {
  const userId = req.user && req.user.id;
  const { oldPassword, newPassword, confirmPassword } = req.body;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }
  if (!oldPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ message: 'All password fields are required.' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'New passwords do not match.' });
  }
  // Strong password validation
  const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
  if (!strongPassword.test(newPassword)) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    });
  }
  try {
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) {
      return res.status(400).json({ message: 'Old password is incorrect.' });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.updated_at = new Date();
    await user.save();
    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    console.error(err); // Log error for debugging
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  // Only super admin can access
  if (!req.user || !isSuperAdminUser(req.user)) {
    return res.status(403).json({ message: 'Access denied. Super admin only.' });
  }
  
  try {
    const users = await User.findAll({ attributes: ['id', 'username', 'email', 'employee_id', 'avatar', 'first_name', 'last_name'] });
    res.json({ users });
  } catch (err) {
    console.error(err); // Log error for debugging
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}; 

exports.editUser = async (req, res) => {
  const { id } = req.params;
  const { username, email, employee_id, job_description } = req.body;
  const superAdminUsername = SUPER_ADMIN_USERNAME;

  // Validation regex
  const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const usernamePattern = /^[a-zA-Z0-9_.-]{3,}$/;
  const employeeIdPattern = /^[A-Z]{2,3}-\d{3,6}$/;

  try {
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    // If editing su-admin, only allow email change
    if (user.username === superAdminUsername) {
      if (typeof email !== 'string' || !emailPattern.test(email)) {
        return res.status(400).json({ message: 'Invalid email format.' });
      }
      // Check email uniqueness (excluding current user)
      const emailCheck = await User.findOne({ where: { email, id: { [Op.ne]: id } } });
      if (emailCheck) {
        return res.status(409).json({ message: 'Email already exists.' });
      }
      user.email = email;
      user.updated_at = new Date();
      await user.save();
      return res.json({ message: 'Super admin email updated successfully.' });
    }
    // For other users: allow all fields (including username)
    // BUGFIX: Block changing to a reserved username
    if (username && RESERVED_USERNAMES.includes(username)) {
      return res.status(400).json({ message: 'این نام کاربری رزرو شده است و قابل استفاده نیست.' });
    }
    // Validate fields
    if (typeof username !== 'string' || !usernamePattern.test(username)) {
      return res.status(400).json({ message: 'Invalid username format.' });
    }
    if (typeof email !== 'string' || !emailPattern.test(email)) {
      return res.status(400).json({ message: 'Invalid email format.' });
    }
    if (typeof employee_id !== 'string' || !employeeIdPattern.test(employee_id)) {
      return res.status(400).json({ message: 'Invalid employee ID format.' });
    }
    // Check uniqueness (excluding current user)
    const uniqueCheck = await User.findOne({
      where: {
        [Op.or]: [
          { username },
          { email },
          { employee_id }
        ],
        id: { [Op.ne]: id }
      }
    });
    if (uniqueCheck) {
      const conflicts = [];
      if (uniqueCheck.username === username) conflicts.push('username');
      if (uniqueCheck.email === email) conflicts.push('email');
      if (uniqueCheck.employee_id === employee_id) conflicts.push('employee ID');
      return res.status(409).json({ message: `${conflicts.join(', ')} already exists.` });
    }
    user.username = username;
    user.email = email;
    user.employee_id = employee_id;
    user.job_description = job_description;
    user.updated_at = new Date();
    await user.save();
    res.json({ message: 'User updated successfully.' });
  } catch (err) {
    console.error(err); // Log error for debugging
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}; 

exports.deleteUser = async (req, res) => {
  const { id } = req.params;
  const superAdminUsername = SUPER_ADMIN_USERNAME;
  try {
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (user.username === superAdminUsername) {
      return res.status(403).json({ message: 'Cannot delete the super admin user.' });
    }
    await user.destroy();
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    console.error(err); // Log error for debugging
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}; 

exports.checkUnique = async (req, res) => {
  const { username, email, employee_id, excludeId } = req.query;
  try {
    let usernameExists = false, emailExists = false, employeeIdExists = false;
    if (username) {
      const where = { username };
      if (excludeId) where.id = { [Op.ne]: excludeId };
      const user = await User.findOne({ where });
      usernameExists = !!user;
    }
    if (email) {
      const where = { email };
      if (excludeId) where.id = { [Op.ne]: excludeId };
      const user = await User.findOne({ where });
      emailExists = !!user;
    }
    if (employee_id) {
      const where = { employee_id };
      if (excludeId) where.id = { [Op.ne]: excludeId };
      const user = await User.findOne({ where });
      employeeIdExists = !!user;
    }
    res.json({ usernameExists, emailExists, employeeIdExists });
  } catch (err) {
    console.error(err); // Log error for debugging
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}; 

exports.resetUserPassword = async (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  // Strong password validation
  const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
  if (!newPassword || !strongPassword.test(newPassword)) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    });
  }
  try {
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.updated_at = new Date();
    await user.save();
    res.json({ message: 'Password reset successfully.' });
  } catch (err) {
    console.error(err); // Log error for debugging
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}; 