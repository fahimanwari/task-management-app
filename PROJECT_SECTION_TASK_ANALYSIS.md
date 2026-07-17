# Project, Section & Task Management - Deep Implementation Analysis

## 🏗️ System Architecture Overview

### Hierarchy Structure
```
Super Admin (su-admin)
├── Creates/Manages Projects
├── Assigns Project Admins
└── Full System Access

Project Admin
├── Manages Assigned Projects
├── Creates/Manages Sections
├── Assigns Section Members
└── Full Project Control

Section Member
├── read_only: View tasks/comments
├── read_write: Create/edit tasks
└── admin: Full section control

Tasks
├── Belong to Sections
├── Have status (todo/in_progress/done)
├── Have priority (low/medium/high)
├── Can be assigned to users
└── Support comments & attachments
```

---

## 📋 Project Management Implementation

### Backend Controller (`projectController.js`)

#### Key Features:
1. **CRUD Operations**: Create, Read, Update, Delete projects
2. **Access Control**: Super Admin only for project management
3. **Validation**: Name patterns, duplicate prevention
4. **Email Notifications**: Project deletion notifications
5. **Role-based Data Access**: Different data for different user roles

#### Core Methods:

**Create Project**
```javascript
exports.createProject = async (req, res) => {
  const { name, description, archived = false, status = 'active' } = req.body;
  
  // Validation
  const namePattern = /^[a-zA-Z0-9 _-]{3,50}$/;
  if (!name || !namePattern.test(name)) {
    return res.status(400).json({ 
      message: 'Project name must be 3-50 characters...' 
    });
  }
  
  // Duplicate prevention
  const existing = await Project.findOne({ where: { name, created_by } });
  if (existing) {
    return res.status(409).json({ 
      message: 'A project with this name already exists.' 
    });
  }
  
  const project = await Project.create({ 
    name, description, created_by, archived, status 
  });
  res.status(201).json(project);
};
```

**Get My Projects (Role-based)**
```javascript
exports.getMyProjects = async (req, res) => {
  const user = req.user;
  
  if (user.username === 'su-admin') {
    // Super Admin: return all projects
    return exports.getAllProjects(req, res);
  }
  
  // Regular users: Get projects via memberships
  const projectMemberships = await ProjectMembership.findAll({
    where: { user_id: user.id }
  });
  
  const sectionMemberships = await SectionMembership.findAll({
    where: { user_id: user.id }
  });
  
  // Combine project access from both sources
  const allProjectIds = Array.from(new Set([
    ...projectMemberships.map(pm => pm.project_id),
    ...sectionMemberships.map(sm => sm.section_id)
  ]));
  
  const projects = await Project.findAll({ 
    where: { id: allProjectIds } 
  });
  
  // Map projects with user roles
  const projectsWithRole = projects.map(project => {
    const membership = projectMemberships.find(m => m.project_id === project.id);
    let role = membership ? membership.role : null;
    
    if (!role) {
      // Check section memberships for this project
      const sectionMembershipsForProject = sectionMemberships.filter(sm => {
        const section = sections.find(s => s.id === sm.section_id);
        return section && section.project_id === project.id;
      });
      
      if (sectionMembershipsForProject.some(sm => sm.access_level === 'read_write')) {
        role = 'read_write';
      } else if (sectionMembershipsForProject.some(sm => sm.access_level === 'read_only')) {
        role = 'read_only';
      }
    }
    
    return { ...project.toJSON(), role };
  });
  
  res.json({ projects: projectsWithRole });
};
```

### Frontend Implementation (`ProjectDetailsPage.jsx`)

#### Key Features:
1. **Role-based UI**: Different views for different user roles
2. **Access Control**: Checks user permissions before rendering
3. **Project Admin Management**: Super Admin can manage project admins
4. **Section Access**: Shows user's accessible sections

#### Access Control Logic:
```javascript
// Access control effect
useEffect(() => {
  if (user?.role === 'super_admin' || user?.username === 'su-admin') {
    setHasAccess(true);
    return;
  }
  
  if (isProjectAdmin(id)) {
    setHasAccess(true);
    return;
  }
  
  const userSections = sectionMemberships.filter(s => s.project_id === id);
  setMySections(userSections);
  setHasAccess(userSections.length > 0);
}, [id, user, sectionMemberships, isProjectAdmin]);
```

#### Role-based Rendering:
```javascript
// Super Admin & Project Admin View
if (isProjectAdmin(id) || isSuperAdmin()) {
  return <AdminProjectView />;
}

// Section Member View
if (!isProjectAdmin(id) && !isSuperAdmin()) {
  return <SectionMemberView sections={mySections} />;
}
```

---

## 📁 Section Management Implementation

### Backend Controller (`sectionController.js`)

#### Key Features:
1. **CRUD Operations**: Create, edit, delete sections
2. **Ordering System**: Sections can be reordered
3. **Access Control**: Project admins and section members
4. **User Management**: Get eligible users for sections

#### Core Methods:

**Create Section**
```javascript
exports.createSection = async (req, res) => {
  const { projectId } = req.params;
  const { name, description, order } = req.body;
  
  // Validation
  if (!name || name.length < 3 || name.length > 50) {
    return res.status(400).json({ 
      message: 'Section name must be 3-50 characters.' 
    });
  }
  
  // Ensure project exists
  const project = await Project.findByPk(projectId);
  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }
  
  // Determine order if not provided
  let sectionOrder = order;
  if (sectionOrder === undefined) {
    const maxOrder = await Section.max('order', { 
      where: { project_id: projectId } 
    });
    sectionOrder = (isNaN(maxOrder) ? 0 : maxOrder + 1);
  }
  
  const section = await Section.create({
    project_id: projectId,
    name,
    description,
    order: sectionOrder,
  });
  
  res.status(201).json(section);
};
```

**Get Sections by Project (with Access Control)**
```javascript
exports.getSectionsByProject = async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user.id;
  
  // Super Admin: All sections
  if (req.user.username === 'su-admin') {
    const sections = await Section.findAll({
      where: { project_id: projectId },
      order: [['order', 'ASC']],
    });
    return res.json(sections);
  }
  
  // Project Admin: All sections in project
  const projectAdmin = await ProjectMembership.findOne({ 
    where: { user_id: userId, project_id: projectId, role: 'project_admin' } 
  });
  if (projectAdmin) {
    const sections = await Section.findAll({
      where: { project_id: projectId },
      order: [['order', 'ASC']],
    });
    return res.json(sections);
  }
  
  // Section Member: Only accessible sections
  const userSectionMemberships = await SectionMembership.findAll({ 
    where: { user_id: userId } 
  });
  const userSectionIds = userSectionMemberships.map(m => m.section_id);
  const projectSections = await Section.findAll({ 
    where: { project_id: projectId } 
  });
  const userHasSection = projectSections.some(s => 
    userSectionIds.includes(s.id)
  );
  
  if (userHasSection) {
    return res.json(projectSections);
  }
  
  return res.status(403).json({ 
    message: 'Access denied. You do not have access to any section in this project.' 
  });
};
```

**Get Eligible Users for Section**
```javascript
exports.getEligibleUsersForSection = async (req, res) => {
  const { sectionId } = req.params;
  const forTask = req.query.for === 'task';
  
  const section = await Section.findOne({ where: { id: sectionId } });
  if (!section) {
    return res.status(404).json({ message: 'Section not found' });
  }
  
  const projectId = section.project_id;
  
  if (forTask) {
    // For task assignment: section members + project admins + super admin
    const sectionMemberships = await SectionMembership.findAll({ 
      where: { section_id: sectionId } 
    });
    const projectAdmins = await ProjectMembership.findAll({ 
      where: { project_id: projectId, role: 'project_admin' } 
    });
    // ... combine and return eligible users
  } else {
    // For section management: all users except super admin and project admins
    const users = await User.findAll({
      where: {
        username: { [Op.ne]: 'su-admin' },
        id: { [Op.notIn]: projectAdminIds }
      },
      attributes: ['id', 'username', 'email', 'employee_id']
    });
    return res.json(users);
  }
};
```

---

## ✅ Task Management Implementation

### Backend Controller (`taskController.js`)

#### Key Features:
1. **CRUD Operations**: Create, read, update, delete tasks
2. **Status Management**: todo, in_progress, done
3. **Priority Levels**: low, medium, high
4. **Assignment System**: Tasks can be assigned to users
5. **Activity Logging**: All changes are logged
6. **Email Notifications**: Task assignment notifications
7. **Filtering & Search**: By status, priority, assignee, text search

#### Core Methods:

**Create Task**
```javascript
exports.createTask = async (req, res) => {
  const { sectionId } = req.params;
  const { title, description, priority, due_date, assigned_to } = req.body;
  const created_by = req.user.id;

  // Validation
  if (!title || title.trim().length < 3) {
    return res.status(400).json({
      message: 'Task title is required and must be at least 3 characters long'
    });
  }

  // Check if section exists
  const section = await Section.findByPk(sectionId);
  if (!section) {
    return res.status(404).json({ message: 'Section not found' });
  }

  // Check if assigned user exists
  if (assigned_to) {
    const userResult = await client.query(
      'SELECT id FROM users WHERE id = $1', [assigned_to]
    );
    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: 'Assigned user not found' });
    }
  }

  const task = await Task.create({
    section_id: sectionId,
    title: title.trim(),
    description: description?.trim() || null,
    priority: priority || 'medium',
    due_date: due_date || null,
    created_by,
    assigned_to: assigned_to || null,
  });

  // Log activity
  await TaskActivity.create({
    task_id: task.id,
    user_id: req.user.id,
    action: 'create',
    details: { task: taskData },
    created_at: new Date()
  });

  // Send email notification
  if (taskData.assigned_to && taskData.assignee && taskData.assignee.email) {
    const html = await renderEmailTemplate('taskAssigned', language, {
      username: taskData.assignee.username,
      taskTitle: taskData.title,
      sectionName: taskData.section?.name || '',
      dueDate: taskData.due_date || ''
    });
    await sendEmail({
      to: taskData.assignee.email,
      subject: language === 'fa' ? 'وظیفه جدید' : 'New Task Assigned',
      html
    });
  }

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: taskData
  });
};
```

**Get Tasks by Section (with Filtering)**
```javascript
exports.getTasksBySection = async (req, res) => {
  const { sectionId } = req.params;
  const { status, priority, assigned_to, search } = req.query;
  const userId = req.user.id;

  // Build where clause for filtering
  let whereClause = { section_id: sectionId };
  
  if (status) whereClause.status = status;
  if (priority) whereClause.priority = priority;
  if (assigned_to) whereClause.assigned_to = assigned_to;
  
  if (search) {
    whereClause[Op.or] = [
      { title: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } }
    ];
  }

  const tasks = await Task.findAll({
    where: whereClause,
    include: [{
      model: Section,
      as: 'section',
      attributes: ['id', 'name']
    }],
    order: [['created_at', 'DESC']]
  });

  // Get user's access level for this section
  const sectionMembership = await SectionMembership.findOne({ 
    where: { user_id: userId, section_id: sectionId } 
  });
  const user_access_level = sectionMembership ? sectionMembership.access_level : null;

  // Get user data for tasks
  const tasksWithUsers = await Promise.all(tasks.map(async (task) => {
    const taskData = task.toJSON();
    
    // Get creator user data
    if (taskData.created_by) {
      const creatorResult = await client.query(
        'SELECT id, username, email FROM users WHERE id = $1',
        [taskData.created_by]
      );
      taskData.creator = creatorResult.rows[0] || null;
    }
    
    // Get assignee user data
    if (taskData.assigned_to) {
      const assigneeResult = await client.query(
        'SELECT id, username, email FROM users WHERE id = $1',
        [taskData.assigned_to]
      );
      taskData.assignee = assigneeResult.rows[0] || null;
    }
    
    taskData.user_access_level = user_access_level;
    return taskData;
  }));

  res.json({
    success: true,
    data: tasksWithUsers,
    count: tasksWithUsers.length
  });
};
```

**Update Task (with Activity Logging)**
```javascript
exports.updateTask = async (req, res) => {
  const { id } = req.params;
  const { title, description, status, priority, due_date, assigned_to } = req.body;

  const task = await Task.findByPk(id);
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  // Update task
  const updateData = {};
  if (title !== undefined) updateData.title = title.trim();
  if (description !== undefined) updateData.description = description?.trim() || null;
  if (status !== undefined) updateData.status = status;
  if (priority !== undefined) updateData.priority = priority;
  if (due_date !== undefined) updateData.due_date = due_date;
  if (assigned_to !== undefined) updateData.assigned_to = assigned_to;

  await task.update(updateData);

  // Log activity
  await TaskActivity.create({
    task_id: id,
    user_id: req.user.id,
    action: 'edit',
    details: {
      oldTask: task.toJSON(),
      newTask: taskData
    },
    created_at: new Date()
  });

  res.json({
    success: true,
    message: 'Task updated successfully',
    data: taskData
  });
};
```

### Frontend Implementation (`SectionTaskManagerPage.jsx`)

#### Key Features:
1. **Role-based Access**: Different permissions for different user roles
2. **Real-time Updates**: Tasks refresh after operations
3. **Form Management**: Create/edit task forms
4. **Status Management**: Change task status
5. **User Assignment**: Assign tasks to eligible users

#### Access Control Logic:
```javascript
// Determine user access level for this section
let canEdit = false;
let accessLevel = getSectionAccessLevel(sectionId);

if (user?.role === 'super_admin' || user?.username === 'su-admin') {
  canEdit = true;
  accessLevel = 'admin';
} else if (accessLevel === 'admin' || accessLevel === 'read_write') {
  canEdit = true;
} else if (section && isProjectAdmin(section.project_id)) {
  canEdit = true;
  accessLevel = 'admin';
}
```

#### Task Operations:
```javascript
// Create/Edit Task
const handleTaskFormSubmit = async (taskData) => {
  try {
    const res = await fetch(`/api/sections/${sectionId}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(taskData)
    });
    
    const data = await res.json();
    if (!res.ok) {
      setSnackbar({ 
        open: true, 
        message: data.message || 'خطا در ایجاد وظیفه', 
        severity: 'error' 
      });
      return;
    }
    
    setTaskFormOpen(false);
    setEditTask(null);
    fetchTasks();
    setSnackbar({ 
      open: true, 
      message: 'وظیفه با موفقیت ایجاد شد', 
      severity: 'success' 
    });
  } catch (err) {
    setSnackbar({ 
      open: true, 
      message: 'خطا در ایجاد وظیفه', 
      severity: 'error' 
    });
  }
};

// Change Task Status
const handleStatusChange = async (taskId, newStatus) => {
  try {
    const res = await fetch(`/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ status: newStatus })
    });
    
    const data = await res.json();
    if (!res.ok) {
      setSnackbar({ 
        open: true, 
        message: data.message || 'خطا در تغییر وضعیت', 
        severity: 'error' 
      });
      return;
    }
    
    fetchTasks();
    setSnackbar({ 
      open: true, 
      message: 'وضعیت وظیفه با موفقیت تغییر کرد', 
      severity: 'success' 
    });
  } catch (err) {
    setSnackbar({ 
      open: true, 
      message: 'خطا در تغییر وضعیت', 
      severity: 'error' 
    });
  }
};
```

---

## 🔐 Access Control & Security

### Role-based Permissions

#### Super Admin (`su-admin`)
- ✅ Full system access
- ✅ Create/manage all projects
- ✅ Assign project admins
- ✅ Access all sections and tasks
- ✅ System-wide statistics

#### Project Admin
- ✅ Full access to assigned projects
- ✅ Create/manage sections in their projects
- ✅ Assign section members
- ✅ Manage tasks in their projects
- ✅ View project statistics

#### Section Member
- **read_only**: View tasks/comments/attachments
- **read_write**: Create/edit/delete tasks, comments, attachments
- **admin**: Full section control including membership management

### Access Control Implementation

#### Backend Middleware
```javascript
// Example: Check section access
const checkSectionAccess = async (userId, sectionId, requiredLevel = 'read_only') => {
  // Check if user is super admin
  const user = await User.findByPk(userId);
  if (user.username === 'su-admin') return true;
  
  // Check section membership
  const membership = await SectionMembership.findOne({
    where: { user_id: userId, section_id: sectionId }
  });
  
  if (!membership) return false;
  
  // Check access level
  const accessLevels = { 'read_only': 1, 'read_write': 2, 'admin': 3 };
  return accessLevels[membership.access_level] >= accessLevels[requiredLevel];
};
```

#### Frontend Access Control
```javascript
// Membership Context for access control
const { getSectionAccessLevel, isProjectAdmin } = useMembership();

// Determine user permissions
const canEdit = accessLevel === 'admin' || accessLevel === 'read_write';
const canDelete = accessLevel === 'admin';
const canAssign = accessLevel === 'admin' || accessLevel === 'read_write';
```

---

## 📊 Dashboard Integration

### How Dashboard Works with Project/Section/Task Management

#### Data Flow:
1. **User Login** → Dashboard loads
2. **API Calls** → `/api/dashboard/personal` and `/api/dashboard/summary`
3. **Role Detection** → Based on memberships
4. **Widget Filtering** → Show relevant widgets per role
5. **Data Display** → Projects, sections, tasks based on access

#### Dashboard Controller Integration:
```javascript
exports.getPersonalDashboard = async (req, res) => {
  const user = req.user;
  
  if (user.username === 'su-admin') {
    // Super Admin: All data
    const projects = await Project.findAll();
    const sections = await Section.findAll();
    const tasks = await Task.findAll();
    
    return res.json({
      projects: projects.map(p => p.toJSON()),
      sections: sections.map(s => s.toJSON()),
      tasks: tasks.map(t => t.toJSON()),
      userRole: 'super_admin',
      welcomeMessage: projects.length === 0 ? 'سیستم خالی است...' : null
    });
  }
  
  // Regular users: Role-based data
  const projectMemberships = await ProjectMembership.findAll({
    where: { user_id: user.id }
  });
  
  const sectionMemberships = await SectionMembership.findAll({
    where: { user_id: user.id }
  });
  
  // Determine user role and access
  let primaryUserRole = 'new_user';
  let welcomeMessage = '';
  
  if (adminProjects.length > 0) {
    primaryUserRole = 'project_admin';
    welcomeMessage = `شما مدیر ${adminProjects.length} پروژه هستید`;
  } else if (readWriteSections.length > 0) {
    primaryUserRole = 'read_write';
    welcomeMessage = `شما دسترسی خواندن و نوشتن به ${readWriteSections.length} بخش دارید`;
  } else if (readOnlySections.length > 0) {
    primaryUserRole = 'read_only';
    welcomeMessage = `شما دسترسی فقط خواندن به ${readOnlySections.length} بخش دارید`;
  } else {
    primaryUserRole = 'new_user';
    welcomeMessage = 'خوش آمدید! برای شروع کار، لطفاً با مدیر سیستم تماس بگیرید...';
  }
  
  return res.json({
    projects: projectsWithAccess,
    sections: sectionsWithAccess,
    tasks: tasks.map(t => t.toJSON()),
    userRole: primaryUserRole,
    welcomeMessage,
    accessSummary: {
      totalProjects: projectsWithAccess.length,
      adminProjects: adminProjects.length,
      readWriteProjects: readWriteProjects.length,
      readOnlyProjects: readOnlyProjects.length,
      totalSections: sectionsWithAccess.length,
      totalTasks: tasks.length
    }
  });
};
```

---

## 🎯 Key Implementation Highlights

### 1. **Comprehensive Access Control**
- Role-based permissions at every level
- Section-level access control
- Project-level administration
- Super admin override capabilities

### 2. **Data Integrity & Validation**
- Input validation on all endpoints
- Duplicate prevention
- Foreign key constraints
- Activity logging for audit trails

### 3. **Real-time Features**
- Email notifications for task assignments
- Activity logging for all changes
- Status tracking and updates
- User presence and typing indicators

### 4. **Scalable Architecture**
- Modular controller structure
- Reusable middleware
- Efficient database queries
- Proper error handling

### 5. **User Experience**
- Role-based UI rendering
- Intuitive navigation
- Responsive design
- Persian language support

This implementation provides a robust, secure, and scalable foundation for project, section, and task management with comprehensive access control and real-time collaboration features. 