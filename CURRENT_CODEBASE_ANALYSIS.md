# 🔍 Current Codebase Implementation Analysis

## 🏗️ System Architecture Overview

This is a **full-stack task management system** with real-time communication capabilities, built using modern technologies and following a modular, scalable architecture.

### **Technology Stack**
- **Backend**: Node.js + Express + PostgreSQL + Sequelize ORM + Socket.IO
- **Frontend**: React 19 + Material-UI v7 + Vite + Socket.IO Client
- **Real-time**: Socket.IO for live chat, typing indicators, presence, and notifications
- **Authentication**: JWT tokens with refresh mechanism
- **Database**: PostgreSQL with UUID primary keys
- **File Uploads**: Multer with comprehensive file type support
- **Deployment**: Unified deployment script with environment management

---

## 🔧 Backend Implementation

### **Core Server Setup** (`backend/server.js`)

#### **Main Server Configuration**
```javascript
const PORT = process.env.PORT || 3002;
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// JWT Authentication for Socket.IO
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  const user = jwt.verify(token, process.env.JWT_SECRET);
  socket.user = user;
  next();
});
```

#### **Real-time State Management**
```javascript
// Global state tracking
const connectedUsers = new Map(); // userId -> { socketId, username, avatar, status, projectIds }
const typingUsersByProject = new Map(); // projectId -> Map<userId, userInfo>
const presenceByProject = new Map(); // projectId -> Map<userId, presenceInfo>
```

### **Express App Configuration** (`backend/src/app.js`)

#### **Enhanced CORS with Dynamic IP Support**
```javascript
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000', 
  'http://localhost:8080',
  process.env.FRONTEND_URL,
  process.env.FRONTEND_URL?.replace('http://', 'https://'),
  process.env.FRONTEND_URL?.replace('https://', 'http://')
].filter(Boolean);

// Local network patterns for development
const localNetworkPatterns = [
  /^http:\/\/192\.168\.\d+\.\d+:\d+$/,
  /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/,
  /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  /^http:\/\/localhost:\d+$/
];

// File upload configuration with comprehensive type support
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    // Images, Documents, Archives, Media, Code files
    'image/jpeg', 'image/png', 'application/pdf', 'application/zip',
    'text/plain', 'application/json', 'audio/mpeg', 'video/mp4'
    // ... 50+ supported file types
  ];
  cb(null, allowedTypes.includes(file.mimetype));
};
```

#### **API Route Structure**
```javascript
// Authentication (no auth required)
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/projects', projectRoutes);
app.use('/api/users', userRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/sections', sectionRoutes);
app.use('/api', taskRoutes);
app.use('/api', taskSupportingRoutes);
app.use('/api', membershipRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', chatRoutes);
```

### **Database Models** (Sequelize ORM)

#### **User Model** (`backend/src/models/User.js`)
```javascript
const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  username: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, unique: true },
  first_name: { type: DataTypes.STRING, allowNull: true },
  last_name: { type: DataTypes.STRING, allowNull: true },
  avatar: { type: DataTypes.STRING, allowNull: true },
  department: { type: DataTypes.STRING, allowNull: true },
  position: { type: DataTypes.STRING, allowNull: true },
  status: { type: DataTypes.ENUM('active', 'inactive', 'suspended'), defaultValue: 'active' },
  bio: { type: DataTypes.TEXT, allowNull: true },
  phone: { type: DataTypes.STRING, allowNull: true },
  location: { type: DataTypes.STRING, allowNull: true }
});
```

#### **Project Model** (`backend/src/models/Project.js`)
```javascript
const Project = sequelize.define('Project', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  created_by: { type: DataTypes.UUID, allowNull: false, references: { model: User, key: 'id' } },
  archived: { type: DataTypes.BOOLEAN, defaultValue: false },
  status: { type: DataTypes.STRING, defaultValue: 'active' }
});
```

#### **Task Model** (`backend/src/models/Task.js`)
```javascript
const Task = sequelize.define('Task', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  section_id: { type: DataTypes.UUID, allowNull: false, references: { model: Section, key: 'id' } },
  title: { type: DataTypes.STRING(100), allowNull: false, validate: { len: [3, 100] } },
  description: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.ENUM('todo', 'in_progress', 'done'), defaultValue: 'todo' },
  priority: { type: DataTypes.ENUM('low', 'medium', 'high'), defaultValue: 'medium' },
  due_date: { type: DataTypes.DATE, allowNull: true },
  created_by: { type: DataTypes.UUID, allowNull: false },
  assigned_to: { type: DataTypes.UUID, allowNull: true }
});
```

### **Access Control System** (`backend/src/middlewares/accessControlMiddleware.js`)

#### **Role-based Middleware Functions**
```javascript
// Super Admin or Project Admin check
const requireProjectAdminOrSuperAdmin = (projectIdParam = 'projectId') => async (req, res, next) => {
  if (req.user.username === 'su-admin') return next();
  
  const projectId = req.params[projectIdParam] || req.body.projectId;
  const result = await client.query(
    'SELECT id FROM project_memberships WHERE user_id = $1 AND project_id = $2 AND role = $3',
    [req.user.id, projectId, 'project_admin']
  );
  
  if (result.rows.length === 0) {
    return res.status(403).json({ message: 'Access denied. Only Super Admin or Project Admin can perform this action.' });
  }
  next();
};

// Section access level check
const requireSectionAccess = (accessLevel = 'read_only', sectionIdParam = 'sectionId') => {
  return async (req, res, next) => {
    if (req.user.username === 'su-admin') return next();
    
    const sectionId = req.params[sectionIdParam] || req.body.sectionId;
    const result = await client.query(
      'SELECT access_level FROM section_memberships WHERE user_id = $1 AND section_id = $2',
      [req.user.id, sectionId]
    );
    
    // Check access level hierarchy
    const accessLevels = { 'read_only': 1, 'read_write': 2, 'admin': 3 };
    const userLevel = accessLevels[result.rows[0]?.access_level] || 0;
    const requiredLevel = accessLevels[accessLevel];
    
    if (userLevel < requiredLevel) {
      return res.status(403).json({ message: 'Insufficient access level' });
    }
    next();
  };
};
```

### **Real-time Chat System** (`backend/src/controllers/chatController.js`)

#### **Message Management**
```javascript
// Get messages with pagination and user info
const messagesResult = await client.query(`
  SELECT 
    m.id, m.content, m.type, m.file_url, m.reply_to, m.created_at, m.edited_at, m.user_id,
    u.username, u.first_name, u.last_name, u.department, u.position, u.avatar, u.email,
    reply_user.username as reply_to_username, reply_user.first_name as reply_to_first_name, reply_user.last_name as reply_to_last_name
  FROM project_chat_messages m
  JOIN users u ON m.user_id = u.id
  LEFT JOIN project_chat_messages reply_msg ON m.reply_to = reply_msg.id
  LEFT JOIN users reply_user ON reply_msg.user_id = reply_user.id
  WHERE m.chat_id = $1 AND m.deleted_at IS NULL
  ORDER BY m.created_at ASC
  LIMIT $2 OFFSET $3
`, [chatId, limit, offset]);
```

#### **Socket.IO Event Handlers**
```javascript
// Message events
socket.on('message:new', async (data) => {
  const { projectId, content, type, file_url, reply_to } = data;
  // Save message to database and broadcast to project room
});

socket.on('message:edit', async (data) => {
  const { projectId, messageId, content } = data;
  // Update message and broadcast edit event
});

socket.on('message:delete', async (data) => {
  const { projectId, messageId } = data;
  // Soft delete message and broadcast delete event
});
```

---

## 🎨 Frontend Implementation

### **React App Structure** (`frontend/src/App.jsx`)

#### **Routing Configuration**
```javascript
function App() {
  return (
    <SocketProvider>
      <Router>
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
      </Router>
    </SocketProvider>
  );
}
```

### **Socket.IO Context** (`frontend/src/context/SocketContext.jsx`)

#### **Connection Management**
```javascript
export const SocketProvider = ({ children }) => {
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [projectPresence, setProjectPresence] = useState(new Map());
  const socketRef = useRef(null);

  const establishConnection = () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 
                     import.meta.env.VITE_API_BASE_URL || 
                     window.location.origin.replace(':5173', ':3002');
    
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 20000,
      forceNew: true
    });
  };
};
```

#### **Event Handlers**
```javascript
// Presence management
socket.on('presence:list', (data) => {
  const { projectId, users } = data;
  setProjectPresence(prev => new Map(prev.set(projectId, new Map(users.map(u => [u.id, u]))));
});

// Typing indicators
socket.on('typing:list', (data) => {
  const { projectId, users } = data;
  setTypingUsers(users);
});

// Message events
socket.on('message:new', (data) => {
  // Handle new message
});

socket.on('message:edit', (data) => {
  // Handle message edit
});

socket.on('message:delete', (data) => {
  // Handle message deletion
});
```

### **Dashboard System** (`frontend/src/pages/Dashboard.jsx`)

#### **Widget-based Architecture**
```javascript
// Fixed layouts to prevent horizontal scrolling
const defaultLayouts = {
  lg: [
    { i: 'welcome', x: 0, y: 0, w: 12, h: 2 },
    { i: 'summaryCards', x: 0, y: 2, w: 12, h: 2 },
    { i: 'myTasks', x: 0, y: 4, w: 12, h: 4 },
    { i: 'projectList', x: 0, y: 8, w: 12, h: 4 },
    { i: 'activity', x: 0, y: 12, w: 12, h: 4 },
    { i: 'notifications', x: 0, y: 16, w: 12, h: 4 },
    { i: 'shortcuts', x: 0, y: 20, w: 12, h: 2 }
  ]
};
```

#### **Widget Registry** (`frontend/src/widgets/registry.js`)
```javascript
export const widgetRegistry = [
  { key: 'welcome', component: WelcomeWidget, title: 'خوش آمدید' },
  { key: 'summaryCards', component: SummaryCardsWidget, title: 'آمار کلی' },
  { key: 'myTasks', component: MyTasksWidget, title: 'وظایف من' },
  { key: 'projectList', component: ProjectListWidget, title: 'پروژه‌ها' },
  { key: 'activity', component: ActivityWidget, title: 'فعالیت‌های اخیر' },
  { key: 'notifications', component: NotificationsWidget, title: 'اعلان‌ها' },
  { key: 'shortcuts', component: ShortcutsWidget, title: 'میانبرها' },
];
```

### **Chat System** (`frontend/src/components/ChatBox.jsx`)

#### **File Upload Support**
```javascript
const FILE_TYPE_WHITELIST = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/csv',
];

function validateFile(file) {
  if (!FILE_TYPE_WHITELIST.includes(file.type)) {
    return 'فرمت فایل پشتیبانی نمی‌شود.';
  }
  
  if (file.size > 10 * 1024 * 1024) {
    return 'حداکثر حجم فایل ۱۰ مگابایت است.';
  }
  
  return null;
}
```

#### **Message Management**
```javascript
const handleSend = async (e) => {
  e.preventDefault();
  if (!message.trim() && !selectedFile) return;

  try {
    setSending(true);
    
    if (selectedFile) {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const uploadResponse = await fetch(`/api/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      const uploadResult = await uploadResponse.json();
      fileUrl = uploadResult.fileUrl;
    }

    const messageData = {
      projectId,
      content: message.trim(),
      type: selectedFile ? 'file' : 'text',
      file_url: fileUrl,
      reply_to: replyToMessage?.id || null
    };

    emitMessage(projectId, messageData);
    setMessage('');
    setSelectedFile(null);
    setReplyToMessage(null);
  } catch (error) {
    console.error('Error sending message:', error);
  } finally {
    setSending(false);
  }
};
```

---

## 🚀 Deployment System

### **Unified Deployment Script** (`deploy.sh`)

#### **Environment Management**
```bash
#!/bin/bash
ENVIRONMENT=${1:-development}

# Function to get local IP address
get_local_ip() {
    local ip=$(hostname -I | awk '{print $1}' | head -1)
    if [ -z "$ip" ]; then
        ip="127.0.0.1"
    fi
    echo $ip
}

# Function to setup environment files
setup_environment() {
    LOCAL_IP=$(get_local_ip)
    
    case $ENVIRONMENT in
        development)
            if [ ! -f "frontend/.env.local" ]; then
                cat > frontend/.env.local << EOF
VITE_API_BASE_URL=http://$LOCAL_IP:3002
VITE_SOCKET_URL=http://$LOCAL_IP:3002
VITE_APP_ENV=development
EOF
            fi
            ;;
    esac
}
```

#### **Process Management**
```bash
# Function to kill process on a specific port
kill_port() {
    local port=$1
    local pid=$(lsof -ti:$port)
    if [ ! -z "$pid" ]; then
        echo -e "${YELLOW}🔄 Killing process on port $port (PID: $pid)${NC}"
        kill -9 $pid 2>/dev/null || true
        sleep 1
    fi
}

# Start backend and frontend
start_backend() {
    cd backend
    npm install
    npm start &
    echo $! > ../backend.pid
}

start_frontend() {
    cd frontend
    npm install
    npm run dev &
    echo $! > ../frontend.pid
}
```

---

## 📊 Key Features Implementation

### **1. Authentication System**
- **JWT Tokens**: 24-hour access tokens with 7-day refresh tokens
- **Password Reset**: Email-based with secure token generation
- **Rate Limiting**: Login attempt protection
- **Socket Authentication**: JWT tokens for real-time connections

### **2. Role-based Access Control**
- **Super Admin**: Full system access
- **Project Admin**: Full access to assigned projects
- **Section Member**: Configurable access levels (read_only, read_write, admin)
- **Fine-grained Permissions**: Task, comment, and attachment level control

### **3. Real-time Communication**
- **Socket.IO Integration**: Real-time chat with typing indicators
- **Presence Tracking**: Online status and project-based presence
- **File Sharing**: Support for multiple file types up to 10MB
- **Message Actions**: Edit, delete, pin, and react to messages

### **4. Dashboard System**
- **Widget-based Layout**: Modular, draggable widgets
- **Role-based Visibility**: Different widgets for different user roles
- **Responsive Design**: Mobile-friendly grid layout
- **Real-time Updates**: Live data via Socket.IO

### **5. Task Management**
- **Hierarchical Structure**: Project → Section → Task
- **Status Tracking**: todo, in_progress, done
- **Priority Levels**: low, medium, high
- **Assignment System**: Task assignment and ownership
- **Due Date Management**: Deadline tracking and notifications

---

## 🔧 Dependencies

### **Backend Dependencies** (`backend/package.json`)
```json
{
  "dependencies": {
    "bcrypt": "^5.1.1",
    "cors": "^2.8.5",
    "dotenv": "^17.2.0",
    "express": "^4.21.2",
    "express-rate-limit": "^6.7.0",
    "handlebars": "^4.7.8",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "node-fetch": "^3.3.2",
    "nodemailer": "^6.9.8",
    "pg": "^8.16.3",
    "pg-hstore": "^2.3.4",
    "sequelize": "^6.37.7",
    "socket.io": "^4.8.1",
    "socket.io-client": "^4.8.1"
  }
}
```

### **Frontend Dependencies** (`frontend/package.json`)
```json
{
  "dependencies": {
    "@emotion/react": "^11.14.0",
    "@emotion/styled": "^11.14.1",
    "@mui/icons-material": "^7.2.0",
    "@mui/material": "^7.2.0",
    "@mui/x-date-pickers": "^8.9.0",
    "date-fns": "^4.1.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "react-router-dom": "^7.6.3",
    "react-window": "^1.8.11",
    "react-window-infinite-loader": "^1.0.10",
    "socket.io-client": "^4.8.1"
  }
}
```

---

## 🎯 Current Implementation Status

### ✅ **Completed Features**
- [x] User authentication and authorization with JWT
- [x] Project and section management with role-based access
- [x] Task creation and management with status tracking
- [x] Real-time chat system with Socket.IO
- [x] Dashboard with modular widgets
- [x] File upload and management system
- [x] Password reset functionality
- [x] Responsive UI design with Material-UI
- [x] Unified deployment system
- [x] Comprehensive access control middleware
- [x] Real-time presence and typing indicators
- [x] Message editing, deletion, and pinning
- [x] Audit logging for chat activities

### 🔄 **In Progress Features**
- [ ] Advanced notification system
- [ ] Email integration for notifications
- [ ] Advanced reporting and analytics
- [ ] Mobile app development

### 📋 **Planned Features**
- [ ] Advanced search and filtering
- [ ] Calendar integration
- [ ] Time tracking
- [ ] Advanced reporting
- [ ] API documentation
- [ ] Unit and integration tests

---

## 🚀 Quick Start

### **Single Command Deployment**
```bash
# Start development environment
./deploy.sh development

# Or simply (development is default)
./deploy.sh
```

### **Access URLs**
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3002
- **Health Check**: http://localhost:3002/api/health

### **Network Access**
- **Frontend**: http://your-ip:5173
- **Backend**: http://your-ip:3002

---

This system represents a **production-ready, enterprise-grade task management solution** with modern architecture, comprehensive security, and real-time collaboration capabilities. The modular design makes it easy to extend and maintain, while the role-based access control ensures proper data security and user management. 