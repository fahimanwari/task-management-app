const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const ProjectChat = require('./ProjectChat');
const User = require('./User');

const ProjectChatMessage = sequelize.define('ProjectChatMessage', {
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
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id',
    },
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  edited_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  deleted_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  type: {
    type: DataTypes.STRING(32),
    defaultValue: 'text',
  },
  file_url: {
    type: DataTypes.STRING(512),
    allowNull: true,
  },
  original_filename: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  file_size: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  mimetype: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  reply_to: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'project_chat_messages',
      key: 'id',
    },
  },
}, {
  tableName: 'project_chat_messages',
  timestamps: false,
});

module.exports = ProjectChatMessage; 