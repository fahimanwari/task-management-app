# Deep Codebase Analysis - Task Management System

## 🏗️ System Architecture Overview

This is a **full-stack task management system** with a **modular, scalable architecture** designed for organizational project and task management. The system features real-time communication, role-based access control, and a comprehensive dashboard.

### Technology Stack
- **Backend**: Node.js + Express + PostgreSQL + Sequelize ORM + Socket.IO
- **Frontend**: React 19 + Material-UI v7 + Vite + Socket.IO Client
- **Real-time**: Socket.IO for live chat, typing indicators, presence, and notifications
- **Authentication**: JWT tokens with refresh mechanism
- **Database**: PostgreSQL with UUID primary keys
- **File Uploads**: Multer with 50+ supported file types
- **Dashboard**: Widget-based responsive layout system

---

## 🔧 Backend Architecture

### Core Structure
```
backend/
├── server.js              # Main server with Socket.IO
├── src/
│   ├── app.js             # Express app configuration
│   ├── db.js              # Database connection
│   ├── controllers/       # Business logic
│   ├── models/           # Sequelize models
│   ├── routes/           # API endpoints
│   ├── middlewares/      # Auth & access control
│   ├── services/         # Business services
│   └── utils/            # Helper functions
```

### Key Components

#### 1. **Server Setup (server.js)**
- **Port**: 3002 (configurable via environment)
- **Socket.IO Integration**: Real-time communication
- **JWT Authentication**: Token-based auth for sockets
- **Project-based Rooms**: Users join project-specific chat rooms

#### 2. **Database Models**
- **User**: Extended profile with social links, preferences
- **Project**: Core project entity with status tracking
- **Section**: Project subdivisions
- **Task**: Individual work items with status/priority
- **Memberships**: Role-based access control
- **Chat System**: Real-time messaging with audit logs

#### 3. **Authentication System**
- **JWT Tokens**: 24-hour access, 7-day refresh
- **Password Reset**: Email-based with secure tokens
- **Rate Limiting**: Login attempt protection
- **Role-based Access**: Super Admin, Project Admin, Section Member

#### 4. **API Endpoints**
```
Authentication:
POST   /api/auth/login
POST   /api/auth/request-password-reset
POST   /api/auth/reset-password
POST   /api/auth/refresh-token

Dashboard:
GET    /api/dashboard/summary      # System-wide stats (Super Admin)
GET    /api/dashboard/personal     # User-specific data

Projects:
GET    /api/projects              # List accessible projects
POST   /api/projects              # Create new project
GET    /api/projects/:id          # Project details
PUT    /api/projects/:id          # Update project
DELETE /api/projects/:id          # Delete project

Tasks:
GET    /api/tasks                 # List tasks
POST   /api/tasks                 # Create task
GET    /api/tasks/:id             # Task details
PUT    /api/tasks/:id             # Update task
DELETE /api/tasks/:id             # Delete task

Chat System:
GET    /api/chats/:projectId      # Get project chat
POST   /api/chats/:projectId/messages  # Send message
GET    /api/chats/:projectId/messages  # Get messages
POST   /api/chats/:projectId/messages/:id/edit  # Edit message
DELETE /api/chats/:projectId/messages/:id  # Delete message
POST   /api/chats/:projectId/messages/:id/pin  # Pin message
POST   /api/chats/:projectId/messages/:id/unpin  # Unpin message
GET    /api/chats/:projectId/audit  # Get audit log

File Uploads:
POST   /api/chats/:projectId/upload  # Upload file to chat
POST   /api/tasks/:id/attachments  # Upload task attachment

Membership Management:
GET    /api/memberships/projects/:projectId  # Get project members
POST   /api/memberships/projects/:projectId  # Add project member
DELETE /api/memberships/projects/:projectId/:userId  # Remove member
```

---

## 🎨 Frontend Architecture

### Core Structure
```
frontend/
├── src/
│   ├── App.jsx              # Main app with routing
│   ├── components/          # Reusable UI components
│   ├── pages/              # Page-level components
│   ├── context/            # React context providers
│   ├── widgets/            # Dashboard widgets
│   └── assets/             # Static resources
```

### Key Features

#### 1. **Dashboard System**
- **Widget-based Layout**: Modular, draggable widgets
- **Role-based Visibility**: Different widgets for different user roles
- **Responsive Design**: Mobile-friendly grid layout
- **Real-time Updates**: Live data via Socket.IO

#### 2. **Widget Registry**
```javascript
const widgetRegistry = [
  { key: 'welcome', component: WelcomeWidget, title: 'خوش آمدید' },
  { key: 'summaryCards', component: SummaryCardsWidget, title: 'آمار کلی' },
  { key: 'myTasks', component: MyTasksWidget, title: 'وظایف من' },
  { key: 'projectList', component: ProjectListWidget, title: 'پروژه‌ها' },
  { key: 'activity', component: ActivityWidget, title: 'فعالیت‌های اخیر' },
  { key: 'notifications', component: NotificationsWidget, title: 'اعلان‌ها' },
  { key: 'shortcuts', component: ShortcutsWidget, title: 'میانبرها' },
];
```

#### 3. **Socket.IO Integration**
- **Context Provider**: Global socket management
- **Auto-reconnection**: Robust connection handling
- **Project-based Events**: Real-time chat and typing indicators
- **Authentication**: Token-based socket auth

#### 4. **Routing Structure**
```javascript
<Routes>
  <Route path="/" element={<HomePage />} />
  <Route path="/dashboard" element={<Dashboard />} />
  <Route path="/profile" element={<UserProfilePage />} />
  <Route path="/projects/:id/details" element={<ProjectDetailsPage />} />
  <Route path="/projects/:projectId/chat" element={<ProjectChatPage />} />
  <Route path="/projects/:id/sections" element={<SectionManagementPage />} />
  <Route path="/sections/:sectionId/tasks" element={<SectionTaskManagerPageWrapper />} />
  <Route path="/projects" element={<ProjectsPage />} />
  <Route path="/users" element={<UsersPage />} />
  <Route path="/notifications" element={<NotificationsPage />} />
</Routes>
```

---

## 🔐 Security & Access Control

### Authentication Flow
1. **Login**: Username/password → JWT token + refresh token
2. **Token Storage**: localStorage with automatic cleanup
3. **Socket Auth**: JWT token used for real-time connections
4. **Auto-refresh**: Automatic token renewal

### Role-based Permissions
- **Super Admin** (`su-admin`): Full system access
- **Project Admin**: Full access to assigned projects
- **Section Member**: Configurable access levels:
  - `read_only`: View tasks/comments/attachments
  - `read_write`: Add/edit/delete tasks, comments, attachments
  - `admin`: Full section control

### Access Control Middleware
```javascript
// Example: Task access control
const checkTaskAccess = async (req, res, next) => {
  const taskId = req.params.id;
  const userId = req.user.id;
  
  // Check if user has access to the task's section
  const hasAccess = await checkSectionAccess(userId, taskId);
  if (!hasAccess) {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
};
```

---

## 💬 Real-time Communication

### Socket.IO Events
```javascript
// Client → Server
socket.emit('message:new', { chatId, projectId, content });
socket.emit('user:typing', { projectId, username, userId, avatar });
socket.emit('user:stopped-typing', { projectId, userId });

// Server → Client
socket.on('message:new', (data) => { /* Handle new message */ });
socket.on('typing:list', (users) => { /* Update typing indicators */ });
socket.on('user:online', (data) => { /* Handle user presence */ });
```

### Chat Features
- **Project-based Rooms**: Users join project-specific chat rooms
- **Typing Indicators**: Real-time typing status
- **Message History**: Persistent chat messages
- **File Attachments**: Support for file uploads
- **Message Pinning**: Important message highlighting
- **Audit Logging**: Complete chat activity tracking

---

## 📊 Dashboard Implementation

### Data Flow
1. **User Login** → Token stored → Socket connection established
2. **Dashboard Load** → API calls to `/api/dashboard/personal` and `/api/dashboard/summary`
3. **Widget Rendering** → Role-based widget filtering
4. **Real-time Updates** → Socket events update widget data

### Widget System
```javascript
// Widget wrapper with error handling
const WidgetWrapper = ({ widget, data }) => {
  const [widgetLoading, setWidgetLoading] = useState(false);
  const [widgetError, setWidgetError] = useState('');

  return (
    <Paper sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2, borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
        <Typography variant="h6">{widget.title}</Typography>
      </Box>
      <Box sx={{ flex: 1, p: 2, overflow: 'auto' }}>
        {widgetLoading ? (
          <CircularProgress />
        ) : widgetError ? (
          <Alert severity="error">{widgetError}</Alert>
        ) : (
          <widget.component data={data} />
        )}
      </Box>
    </Paper>
  );
};
```

---

## 🗄️ Database Schema

### Core Tables
```sql
-- Users with extended profiles
CREATE TABLE users (
  id UUID PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE,
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  avatar VARCHAR(500),
  bio TEXT,
  department VARCHAR(255),
  position VARCHAR(255),
  social_links JSONB,
  preferences JSONB,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Projects
CREATE TABLE projects (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_by UUID REFERENCES users(id),
  status VARCHAR(50) DEFAULT 'active',
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sections within projects
CREATE TABLE sections (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  created_by UUID REFERENCES users(id),
  status VARCHAR(50) DEFAULT 'active',
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tasks within sections
CREATE TABLE tasks (
  id UUID PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  status ENUM('todo', 'in_progress', 'done') DEFAULT 'todo',
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  due_date TIMESTAMP,
  created_by UUID NOT NULL,
  assigned_to UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Role-based memberships
CREATE TABLE project_memberships (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  project_id UUID REFERENCES projects(id),
  role VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE section_memberships (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  section_id UUID REFERENCES sections(id),
  access_level ENUM('read_only', 'read_write', 'admin') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🚀 Development & Deployment

### Development Setup
```bash
# Start development environment
./start-dev.sh

# This script:
# 1. Installs dependencies for both backend and frontend
# 2. Starts backend server on port 3002
# 3. Starts frontend dev server on port 5173
# 4. Handles cleanup and error handling
```

### Environment Configuration
```bash
# Backend (.env)
PGUSER=your_db_user
PGPASSWORD=your_db_password
PGDATABASE=your_db_name
PGHOST=localhost
PGPORT=5432
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173

# Frontend (vite.config.js)
export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3002'
    }
  }
});
```

---

## 🔍 Key Features & Capabilities

### 1. **Comprehensive Task Management**
- Project → Section → Task hierarchy
- Status tracking (todo, in_progress, done)
- Priority levels (low, medium, high)
- Due date management
- Assignment and ownership

### 2. **Real-time Collaboration**
- Live chat per project
- Typing indicators
- File sharing
- Message pinning
- Presence indicators

### 3. **Advanced Access Control**
- Role-based permissions
- Section-level access control
- Project-level administration
- Audit logging

### 4. **Responsive Dashboard**
- Widget-based layout
- Role-specific content
- Real-time data updates
- Mobile-friendly design

### 5. **User Management**
- Extended user profiles
- Department and position tracking
- Social links and preferences
- Avatar support

---

## 🐛 Debugging & Monitoring

### Logging System
- **Backend**: Comprehensive console logging with timestamps
- **Frontend**: Browser console logging for debugging
- **Socket.IO**: Connection and event logging
- **Database**: Query logging and error tracking

### Error Handling
- **API Errors**: Structured error responses
- **Socket Errors**: Automatic reconnection
- **Database Errors**: Graceful degradation
- **Frontend Errors**: User-friendly error messages

### Performance Monitoring
- **Database Queries**: Optimized with proper indexing
- **Socket Connections**: Efficient room management
- **Frontend**: Lazy loading and code splitting
- **Caching**: Local storage for user preferences

---

## 📈 Scalability Considerations

### Current Architecture Strengths
- **Modular Design**: Easy to add new features
- **Database Optimization**: Proper indexing and relationships
- **Real-time Capabilities**: Scalable Socket.IO implementation
- **Role-based Access**: Flexible permission system

### Future Enhancement Opportunities
- **Microservices**: Split into smaller, focused services
- **Caching Layer**: Redis for session and data caching
- **Load Balancing**: Multiple server instances
- **Database Sharding**: Horizontal scaling for large datasets
- **CDN Integration**: Static asset delivery optimization

---

## 🎯 Implementation Status

### ✅ Completed Features
- [x] User authentication and authorization
- [x] Project and section management
- [x] Task creation and management
- [x] Real-time chat system
- [x] Dashboard with widgets
- [x] Role-based access control
- [x] File upload and management
- [x] Password reset functionality
- [x] Responsive UI design

### 🔄 In Progress
- [ ] Advanced notification system
- [ ] Activity logging and audit trails
- [ ] Email integration for notifications
- [ ] Advanced reporting and analytics

### 📋 Planned Features
- [ ] Mobile app development
- [ ] Advanced search and filtering
- [ ] Calendar integration
- [ ] Time tracking
- [ ] Advanced reporting
- [ ] API documentation
- [ ] Unit and integration tests

---

This system represents a **production-ready, enterprise-grade task management solution** with modern architecture, comprehensive security, and real-time collaboration capabilities. The modular design makes it easy to extend and maintain, while the role-based access control ensures proper data security and user management. 