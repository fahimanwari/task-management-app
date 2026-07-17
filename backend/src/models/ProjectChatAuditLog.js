const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const ProjectChat = require('./ProjectChat');
const User = require('./User');

const ProjectChatAuditLog = sequelize.define('ProjectChatAuditLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  chat_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: ProjectChat,
      key: 'id',
    },
  },
  action: {
    type: DataTypes.STRING(64),
    allowNull: false,
  },
  actor_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id',
    },
  },
  target_user_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: User,
      key: 'id',
    },
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  details: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
}, {
  tableName: 'project_chat_audit_log',
  timestamps: false,
});

module.exports = ProjectChatAuditLog; 