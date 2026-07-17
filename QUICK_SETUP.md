# 🚀 Quick Setup Guide - Unified Deployment

## ⚡ Single Command to Run Your Application

### **🚀 Start Development Environment**
```bash
# Quick start for development (with network access)
./deploy.sh development

# Or simply (development is default)
./deploy.sh
```

### **🏭 Start Production Environment**
```bash
# Deploy to production
./deploy.sh production
```

### **🧪 Start Staging Environment**
```bash
# Deploy to staging
./deploy.sh staging
```

## 🔧 Environment Configuration

### **Automatic Setup (Recommended)**
The script automatically creates environment files if they don't exist:

```bash
# Just run the command - environment files will be created automatically
./deploy.sh development
```

### **Manual Configuration (Optional)**
If you want to customize the configuration:

```bash
# Copy environment templates
cp frontend/env.example frontend/.env.local
cp backend/env.example backend/.env

# Edit configurations
nano frontend/.env.local
nano backend/.env

# Run deployment
./deploy.sh development
```

## 🌐 Network Access

### **Development Mode**
- **Local Access**: `http://localhost:5173` (Frontend) / `http://localhost:3002` (Backend)
- **Network Access**: Automatically detected and accessible from other devices
- **Socket.IO**: Real-time communication with automatic IP detection

### **Production Mode**
- **Custom Domains**: Configure in environment files
- **SSL Support**: HTTPS with proper certificates
- **Load Balancing**: Ready for production deployment

## 🎯 Key Features

### **✅ Unified Script**
- **Single command** for all environments
- **No conflicts** between different scripts
- **Consistent behavior** across all systems

### **✅ Automatic Configuration**
- **Environment files** created automatically
- **IP detection** for network access
- **Database connection** validation
- **Health checks** for all services

### **✅ Multi-Environment Support**
- **Development**: Local development with hot reload
- **Staging**: Pre-production testing
- **Production**: Live production deployment

## 📋 Usage Examples

### **1. Daily Development**
```bash
# Start development environment
./deploy.sh development

# Access from any device on your network
# Frontend: http://your-ip:5173
# Backend: http://your-ip:3002
```

### **2. Production Deployment**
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

### **3. Staging Deployment**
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

## 🔍 Troubleshooting

### **Socket Connection Issues**
```bash
# Check if backend is running
curl http://localhost:3002/api/health

# Check environment variables
echo $VITE_SOCKET_URL
echo $VITE_API_BASE_URL
```

### **Database Connection Issues**
```bash
# Test database connection
cd backend && node -e "
const { Client } = require('pg');
const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'task_system',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || ''
});
client.connect()
    .then(() => console.log('✅ Database OK'))
    .catch(err => console.error('❌ Database Error:', err.message))
    .finally(() => client.end());
"
```

### **Port Conflicts**
```bash
# Check what's using the ports
lsof -i :3002
lsof -i :5173

# Kill conflicting processes
kill -9 $(lsof -ti:3002)
kill -9 $(lsof -ti:5173)
```

## 🎯 Benefits of Unified Approach

1. **Single Command**: One script for all environments
2. **No Conflicts**: No competing scripts or configurations
3. **Automatic Setup**: Environment files created automatically
4. **Network Ready**: Works on any network without configuration
5. **Production Ready**: Proper environment management for production

## 📞 Support

If you encounter issues:

1. **Check logs**: Look for error messages in console
2. **Verify environment**: Ensure environment files are correct
3. **Test connectivity**: Check network and database connections
4. **Restart clean**: Kill all processes and restart

This unified approach ensures your application works consistently across all environments with a single, reliable command! 