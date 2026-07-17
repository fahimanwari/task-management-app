# 🚀 Task Management System

## ⚡ Quick Start

### **Single Command to Run Everything**
```bash
# Start development environment
./deploy.sh development

# Or simply (development is default)
./deploy.sh
```

## 🎯 What This Does

- ✅ **Starts Backend** (Node.js + Express + Socket.IO)
- ✅ **Starts Frontend** (React + Vite)
- ✅ **Network Access** (accessible from other devices)
- ✅ **Database Connection** (PostgreSQL)
- ✅ **Real-time Chat** (Socket.IO with presence)
- ✅ **Environment Setup** (automatic configuration)

## 🌐 Access URLs

### **Local Access**
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3002
- **Health Check**: http://localhost:3002/api/health

### **Network Access** (from other devices)
- **Frontend**: http://your-ip:5173
- **Backend**: http://your-ip:3002

## 🏭 Production Deployment

```bash
# Create production environment files
cp frontend/env.example frontend/env.production
cp backend/env.example backend/env.production

# Edit production configurations
nano frontend/env.production
nano backend/env.production

# Deploy to production
./deploy.sh production
```

## 🧪 Staging Deployment

```bash
# Create staging environment files
cp frontend/env.example frontend/env.staging
cp backend/env.example backend/env.staging

# Edit staging configurations
nano frontend/env.staging
nano backend/env.staging

# Deploy to staging
./deploy.sh staging
```

## 🔧 Environment Configuration

The script automatically creates environment files if they don't exist. For manual configuration:

```bash
# Copy environment templates
cp frontend/env.example frontend/.env.local
cp backend/env.example backend/.env

# Edit configurations
nano frontend/.env.local
nano backend/.env
```

## 🛑 Stop the Application

Press `Ctrl+C` in the terminal where you ran `./deploy.sh`

## 📋 Features

### **🎯 Core Functionality**
- **Real-time Chat**: Socket.IO with presence tracking, typing indicators, and file attachments
- **Project Management**: Create and manage projects with section-based organization
- **Task Management**: Assign and track tasks with status updates and comments
- **User Management**: Role-based access control with department and position tracking
- **Dashboard System**: Widget-based responsive dashboard with real-time statistics

### **🔄 Real-time Features**
- **Live Chat**: Project-based chat rooms with message editing/deletion
- **Presence Tracking**: See who's online in each project
- **Typing Indicators**: Real-time typing notifications
- **File Attachments**: Support for 50+ file types
- **Pinned Messages**: Important message highlighting
- **Audit Logs**: Complete activity tracking

### **📱 User Experience**
- **Responsive Design**: Works on all devices
- **Material-UI v7**: Modern, accessible interface
- **Real-time Notifications**: Live updates across the system
- **Customizable Dashboard**: Drag-and-drop widget layout
- **Advanced Search**: Find projects, tasks, and messages quickly

## 🔍 Troubleshooting

### **Port Already in Use**
```bash
# Kill processes using the ports
kill -9 $(lsof -ti:3002)
kill -9 $(lsof -ti:5173)
```

### **Database Connection Failed**
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Start PostgreSQL if needed
sudo systemctl start postgresql
```

### **Socket Connection Issues**
```bash
# Check backend health
curl http://localhost:3002/api/health
```

## 📚 Documentation

- **Quick Setup**: `QUICK_SETUP.md` - Get started in minutes
- **Deployment Guide**: `DEPLOYMENT_GUIDE.md` - Multi-environment deployment
- **Codebase Analysis**: `DEEP_CODEBASE_ANALYSIS.md` - Technical architecture
- **Current Implementation**: `CURRENT_CODEBASE_ANALYSIS.md` - Detailed system overview
- **Access Control**: `ACCESS_CONTROL_ANALYSIS.md` - Security and permissions
- **Dashboard Guide**: `DASHBOARD_IMPLEMENTATION_GUIDE.md` - Widget system

## 🎯 Benefits

1. **Single Command**: One script for all environments
2. **No Conflicts**: Unified approach eliminates script conflicts
3. **Automatic Setup**: Environment files created automatically
4. **Network Ready**: Works on any network without configuration
5. **Production Ready**: Proper environment management

---

**🚀 Ready to deploy anywhere with a single command!** 