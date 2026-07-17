# Backend (Node.js/Express)

## 🚀 Backend Execution

- **Development**: `npm start` (or use deploy.sh)
- **Database connection and JWT configuration** in `.env` file

## 🏗️ System Architecture

### **Core Components**
- **Express Server**: RESTful API with Socket.IO integration
- **PostgreSQL Database**: With Sequelize ORM
- **JWT Authentication**: Token-based auth with refresh mechanism
- **Real-time Communication**: Socket.IO for chat, presence, and notifications
- **File Upload System**: Multer with 50+ supported file types

### **Key Features**
- **Project Management**: CRUD operations with role-based access
- **Task Management**: Full task lifecycle with attachments
- **Real-time Chat**: Advanced chat system with typing indicators
- **User Management**: Comprehensive user profiles and permissions
- **Audit Logging**: Complete activity tracking

## 📁 Project Structure

```
backend/src/
├── routes/             # API endpoints
│   ├── chatRoutes.js   # Chat functionality (9.1KB)
│   ├── projectRoutes.js # Project management
│   ├── taskRoutes.js   # Task operations (3.1KB)
│   └── ...
├── controllers/        # Business logic
│   ├── chatController.js # Chat operations (1.3KB)
│   └── ...
├── models/            # Database models
│   ├── User.js        # User model
│   ├── Project.js     # Project model
│   └── ...
├── middlewares/       # Authentication & access control
└── utils/             # Helper functions
```

## 🌐 Serving Frontend Build (Production)

After building frontend (`npm run build` in frontend folder), serve the build output with Express:

```js
const path = require('path');
app.use(express.static(path.join(__dirname, '../../frontend/dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
});
```

## 🏭 Production Recommendations
- Use nginx or apache as reverse proxy (see frontend/README.md)
- Route all `/api` requests to backend, others to frontend
- Implement proper SSL/TLS certificates
- Set up database connection pooling
- Configure proper logging and monitoring

---
