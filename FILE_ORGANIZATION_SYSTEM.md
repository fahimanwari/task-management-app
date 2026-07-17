# 📁 Scalable File Organization System

## 🎯 Overview

The new file organization system provides a scalable, organized structure for managing files across multiple projects, sections, tasks, and chat systems. This system is designed to handle enterprise-scale deployments with 100+ projects, 50+ sections per project, and thousands of tasks.

## 🏗️ Directory Structure

```
uploads/
├── projects/                    # All project-related files
│   └── {projectId}/            # Individual project directories
│       ├── chat/               # Project chat files
│       │   └── {messageId}_{timestamp}_{originalName}
│       ├── tasks/              # Task attachments
│       │   └── {sectionId}/    # Section-specific task files
│       │       └── {taskId}/   # Task-specific attachments
│       │           └── {attachmentId}_{timestamp}_{originalName}
│       └── documents/          # Project documents
│           └── {documentId}_{timestamp}_{originalName}
├── avatars/                    # User profile pictures
│   └── {userId}_{timestamp}_{originalName}
├── temp/                       # Temporary uploads
│   └── {sessionId}_{timestamp}_{originalName}
└── system/                     # System files
    ├── backups/                # Database backups
    └── logs/                   # System logs
```

## 🔧 Key Features

### 1. **Scalable Organization**
- **Project-based**: Each project has its own directory
- **Section-based**: Tasks are organized by sections within projects
- **Context-aware**: Files are stored with full context information

### 2. **Secure File Naming**
- **Unique identifiers**: Prevents filename conflicts
- **Context embedding**: File paths contain all relevant IDs
- **Timestamp-based**: Ensures uniqueness across time
- **Original name preservation**: Maintains user-friendly names

### 3. **Access Control**
- **Project-level isolation**: Files are isolated by project
- **Permission-based access**: Users can only access files they have permission for
- **Audit trail**: Full tracking of file access and modifications

### 4. **Performance Optimization**
- **Hierarchical structure**: Efficient file system operations
- **Caching-friendly**: Optimized for CDN and caching systems
- **Backup-friendly**: Easy to backup individual projects

## 📊 File Path Examples

### Chat Files
```
uploads/projects/671b4572-4e86-4b25-8e5c-0d3cef31f33b/chat/
├── a5f65c70-3d58-430c-be61-7c29427e1fd8_671b4572-4e86-4b25-8e5c-0d3cef31f33b_abc123_1754298479_document.pdf
└── a5f65c70-3d58-430c-be61-7c29427e1fd8_671b4572-4e86-4b25-8e5c-0d3cef31f33b_def456_1754298480_image.jpg
```

### Task Attachments
```
uploads/projects/671b4572-4e86-4b25-8e5c-0d3cef31f33b/tasks/
├── 1b36d2c8-5386-4f4f-8959-7f439fb49f28/                    # Section ID
│   └── 1dd22eaa-e540-4c98-bf9a-7039ca5eb9ca/               # Task ID
│       ├── c9cd05bc-66b6-4c21-83a0-bd3c1b75c029_1754298479_report.pdf
│       └── 422be84f-3116-4567-810e-498e3396c929_1754298480_screenshot.png
└── cf65d884-ff82-4090-ab71-4c2c2e0f579c/                   # Another section
    └── 5a6cc620-a581-4f8b-80cc-2ea49a87cdb8/               # Another task
        └── 96e7c54d-59c6-47d3-859e-6e0e2defcbb1_1754298481_document.docx
```

### User Avatars
```
uploads/avatars/
├── a5f65c70-3d58-430c-be61-7c29427e1fd8_1754298479_profile.jpg
└── b7c8d9e0-f1g2-43h4-i5j6-7k8l9m0n1o2p_1754298480_avatar.png
```

## 🚀 Implementation

### 1. **File Organization Utility**
```javascript
const fileOrganization = require('./utils/fileOrganization');

// Chat files
const chatPath = fileOrganization.getChatFilePath(
  projectId, 
  messageId, 
  originalName, 
  userId
);

// Task attachments
const taskPath = fileOrganization.getTaskAttachmentPath(
  projectId, 
  sectionId, 
  taskId, 
  attachmentId, 
  originalName, 
  userId
);

// User avatars
const avatarPath = fileOrganization.getAvatarPath(
  userId, 
  originalName
);
```

### 2. **Database Integration**
The system automatically updates database records with new file paths when files are moved to the organized structure.

### 3. **Migration System**
```bash
# Run the migration script
cd backend
node migrate-files.js
```

## 📈 Scalability Benefits

### **For 100 Projects with 50 Sections Each:**
- **Organized structure**: Easy to locate files by project/section
- **No conflicts**: Unique file paths prevent collisions
- **Efficient queries**: Database queries can target specific projects
- **Backup efficiency**: Can backup individual projects

### **For Enterprise Deployment:**
- **Multi-tenant ready**: Each project is isolated
- **CDN integration**: Easy to configure CDN for specific projects
- **Storage optimization**: Can implement tiered storage
- **Compliance**: Easy to implement data retention policies

## 🔒 Security Features

### 1. **Access Control**
- **Project isolation**: Users can only access files in their projects
- **Section-level permissions**: Fine-grained access control
- **User ownership**: Users can always access their own files

### 2. **File Validation**
- **MIME type checking**: Prevents malicious file uploads
- **Size limits**: Configurable file size restrictions
- **Extension validation**: Whitelist of allowed file types

### 3. **Audit Trail**
- **Access logging**: Track who accessed what files
- **Modification tracking**: Log all file changes
- **Deletion protection**: Prevent accidental file deletion

## 🛠️ Maintenance

### **Storage Statistics**
```javascript
const stats = await fileOrganization.getStorageStats();
// Returns:
{
  total: 1073741824,        // Total storage in bytes
  projects: 50,            // Number of projects
  avatars: 1048576,        // Avatar storage in bytes
  temp: 524288,           // Temporary files in bytes
  system: 2097152,        // System files in bytes
  breakdown: {            // Per-project breakdown
    'project-id-1': 52428800,
    'project-id-2': 104857600
  }
}
```

### **Cleanup Operations**
```javascript
// Clean up orphaned temporary files
await fileOrganization.cleanupOrphanedFiles();

// Get orphaned file statistics
const orphanedStats = await fileOrganization.getOrphanedFileStats();
```

### **Backup Strategy**
```bash
# Backup specific project
tar -czf backup-project-123.tar.gz uploads/projects/123/

# Backup all projects
tar -czf backup-all-projects.tar.gz uploads/projects/

# Backup system files
tar -czf backup-system.tar.gz uploads/system/
```

## 📋 Migration Guide

### **Before Migration:**
1. **Backup existing files**: Create a complete backup
2. **Stop the application**: Prevent new file uploads
3. **Review file inventory**: Understand current file structure

### **During Migration:**
1. **Run migration script**: `node migrate-files.js`
2. **Monitor progress**: Check migration logs
3. **Verify integrity**: Ensure all files are moved correctly

### **After Migration:**
1. **Test file access**: Verify all files are accessible
2. **Update configurations**: Update any hardcoded paths
3. **Monitor performance**: Check for any performance impacts

## 🎯 Benefits Summary

### **For Developers:**
- **Clear structure**: Easy to understand and maintain
- **Scalable code**: No need to refactor for growth
- **Better debugging**: Clear file paths for troubleshooting

### **For System Administrators:**
- **Easy backup**: Project-based backup strategies
- **Storage management**: Clear storage allocation
- **Security**: Isolated file access

### **For End Users:**
- **Faster access**: Optimized file retrieval
- **Better organization**: Logical file structure
- **Reliable system**: Reduced file conflicts

## 🔮 Future Enhancements

### **Planned Features:**
1. **Version control**: File versioning system
2. **Compression**: Automatic file compression
3. **CDN integration**: Direct CDN upload support
4. **Metadata indexing**: Advanced file search capabilities
5. **Storage tiering**: Hot/cold storage optimization

### **Enterprise Features:**
1. **Multi-region support**: Geographic file distribution
2. **Compliance tools**: GDPR, HIPAA compliance features
3. **Advanced analytics**: File usage analytics
4. **Integration APIs**: Third-party system integration

---

## 📞 Support

For questions or issues with the file organization system:
1. Check the migration logs for detailed information
2. Review the file organization utility documentation
3. Contact the development team for technical support

**Version**: 1.0.0  
**Last Updated**: August 2025  
**Compatibility**: Node.js 18+, PostgreSQL 12+ 