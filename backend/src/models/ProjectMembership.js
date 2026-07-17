const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const { v4: uuidv4 } = require('uuid');

const ProjectMembership = sequelize.define('ProjectMembership', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: DataTypes.UUIDV4
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  project_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  role: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'project_admin'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'project_memberships',
  timestamps: false
});

// Add a static create method for plain object creation with UUID
typeof ProjectMembership.create !== 'function' && (ProjectMembership.create = function({ user_id, project_id, role = 'project_admin' }) {
  return {
    id: uuidv4(),
    user_id,
    project_id,
    role,
    created_at: new Date(),
    updated_at: new Date(),
  };
});

// Add a static createPlain method for plain object creation with UUID
ProjectMembership.createPlain = function({ user_id, project_id, role = 'project_admin' }) {
  const { v4: uuidv4 } = require('uuid');
  return {
    id: uuidv4(),
    user_id,
    project_id,
    role,
    created_at: new Date(),
    updated_at: new Date(),
  };
};

module.exports = ProjectMembership; 