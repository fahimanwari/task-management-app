const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const { v4: uuidv4 } = require('uuid');

const SectionMembership = sequelize.define('SectionMembership', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: DataTypes.UUIDV4
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  section_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  access_level: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'read_only'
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
  tableName: 'section_memberships',
  timestamps: false
});

// Add a static createPlain method for plain object creation with UUID
SectionMembership.createPlain = function({ user_id, section_id, access_level = 'read_only' }) {
  return {
    id: uuidv4(),
    user_id,
    section_id,
    access_level,
    created_at: new Date(),
    updated_at: new Date(),
  };
};

module.exports = SectionMembership; 