const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const Project = require('./Project');

const ProjectChat = sequelize.define('ProjectChat', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  project_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Project,
      key: 'id',
    },
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'project_chats',
  timestamps: false,
});

module.exports = ProjectChat; 