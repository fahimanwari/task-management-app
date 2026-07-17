const User = require('./User');
const Project = require('./Project');
const ProjectChat = require('./ProjectChat');
const ProjectChatMessage = require('./ProjectChatMessage');
const ProjectChatMember = require('./ProjectChatMember');
const ProjectChatPin = require('./ProjectChatPin');
const ProjectChatAuditLog = require('./ProjectChatAuditLog');

// User associations
User.hasMany(ProjectChatMessage, { foreignKey: 'user_id' });
User.hasMany(ProjectChatMember, { foreignKey: 'user_id' });
User.hasMany(ProjectChatPin, { foreignKey: 'pinned_by' });
User.hasMany(ProjectChatAuditLog, { foreignKey: 'actor_id' });

// Project associations
Project.hasOne(ProjectChat, { foreignKey: 'project_id' });

// ProjectChat associations
ProjectChat.belongsTo(Project, { foreignKey: 'project_id' });
ProjectChat.hasMany(ProjectChatMessage, { foreignKey: 'chat_id' });
ProjectChat.hasMany(ProjectChatMember, { foreignKey: 'chat_id' });
ProjectChat.hasMany(ProjectChatPin, { foreignKey: 'chat_id' });
ProjectChat.hasMany(ProjectChatAuditLog, { foreignKey: 'chat_id' });

// ProjectChatMessage associations
ProjectChatMessage.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
ProjectChatMessage.belongsTo(ProjectChat, { foreignKey: 'chat_id' });

// ProjectChatMember associations
ProjectChatMember.belongsTo(User, { foreignKey: 'user_id' });
ProjectChatMember.belongsTo(ProjectChat, { foreignKey: 'chat_id' });

// ProjectChatPin associations
ProjectChatPin.belongsTo(ProjectChat, { foreignKey: 'chat_id' });
ProjectChatPin.belongsTo(ProjectChatMessage, { foreignKey: 'message_id' });
ProjectChatPin.belongsTo(User, { foreignKey: 'pinned_by' });

// ProjectChatAuditLog associations
ProjectChatAuditLog.belongsTo(ProjectChat, { foreignKey: 'chat_id' });
ProjectChatAuditLog.belongsTo(User, { foreignKey: 'actor_id' });

module.exports = {
  User,
  Project,
  ProjectChat,
  ProjectChatMessage,
  ProjectChatMember,
  ProjectChatPin,
  ProjectChatAuditLog
}; 