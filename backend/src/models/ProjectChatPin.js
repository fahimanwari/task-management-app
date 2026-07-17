const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const ProjectChat = require('./ProjectChat');
const ProjectChatMessage = require('./ProjectChatMessage');
const User = require('./User');

const ProjectChatPin = sequelize.define('ProjectChatPin', {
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
  message_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: ProjectChatMessage,
      key: 'id',
    },
  },
  pinned_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id',
    },
  },
  pinned_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'project_chat_pins',
  timestamps: false,
});

module.exports = ProjectChatPin; 