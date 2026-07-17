# 🚀 Multi-Environment Deployment Guide

## 📋 Overview

This guide explains how to deploy your task management system to different environments (development, staging, production) without hardcoded IP addresses or environment-specific configurations.

## 🏗️ Environment Structure

### **Supported Environments**
- **Development**: Local development with hot reload
- **Staging**: Pre-production testing environment
- **Production**: Live production environment

### **Configuration Files**
```
├── frontend/
│   ├── env.example          # Development environment template
│   ├── env.staging          # Staging environment (create as needed)
│   ├── env.production       # Production environment (create as needed)
│   └── .env.local           # Local environment (auto-generated)
├── backend/
│   ├── env.example          # Development environment template
│   ├── env.staging          # Staging environment (create as needed)
│   ├── env.production       # Production environment (create as needed)
│   └── .env                 # Local environment (auto-generated)
└── deploy.sh                # Multi-environment deployment script
```

## 🔧 Environment Configuration

### **1. Development Environment**

**Frontend Configuration (`frontend/env.example`):**
```bash
# Development Environment (Local)
VITE_API_BASE_URL=http://localhost:3002
VITE_SOCKET_URL=http://localhost:3002
VITE_APP_ENV=development
```

**Backend Configuration (`backend/env.example`):**
```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=task_system
DB_USER=postgres
DB_PASS=your_password_here

# Server Configuration
PORT=3002
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here

# Frontend URL (for CORS and email links)
FRONTEND_URL=http://localhost:5173
```

### **2. Staging Environment**

**Frontend Configuration (`frontend/env.staging`):**
```bash
# Staging Environment
VITE_API_BASE_URL=https://staging-api.yourdomain.com
VITE_SOCKET_URL=https://staging-api.yourdomain.com
VITE_APP_ENV=staging
```

**Backend Configuration (`backend/env.staging`):**
```bash
# Database Configuration
DB_HOST=your-staging-db-host
DB_PORT=5432
DB_NAME=task_system_staging
DB_USER=your_staging_user
DB_PASS=your_staging_password

# Server Configuration
PORT=3002
NODE_ENV=staging

# JWT Configuration
JWT_SECRET=your_staging_jwt_secret

# Frontend URL
FRONTEND_URL=https://staging.yourdomain.com
```

### **3. Production Environment**

**Frontend Configuration (`frontend/env.production`):**
```bash
# Production Environment
VITE_API_BASE_URL=https://api.yourdomain.com
VITE_SOCKET_URL=https://api.yourdomain.com
VITE_APP_ENV=production
```

**Backend Configuration (`backend/env.production`):**
```bash
# Database Configuration
DB_HOST=your-production-db-host
DB_PORT=5432
DB_NAME=task_system_prod
DB_USER=your_prod_user
DB_PASS=your_prod_password

# Server Configuration
PORT=3002
NODE_ENV=production

# JWT Configuration
JWT_SECRET=your_production_jwt_secret

# Frontend URL
FRONTEND_URL=https://yourdomain.com
```

## 🚀 Deployment Commands

### **Development Deployment**
```bash
# Deploy to development environment
./deploy.sh development

# Or simply (development is default)
./deploy.sh
```

### **Staging Deployment**
```bash
# Deploy to staging environment
./deploy.sh staging
```

### **Production Deployment**
```bash
# Deploy to production environment
./deploy.sh production
```

## 🔄 Deployment Process

### **1. Environment Validation**
- Validates the specified environment
- Ensures environment-specific files exist

### **2. Environment Setup**
- Copies appropriate environment files
- Sets up configuration for the target environment

### **3. Dependency Installation**
- Installs backend dependencies
- Installs frontend dependencies

### **4. Testing (Staging/Production)**
- Runs backend tests
- Runs frontend tests
- Ensures code quality before deployment

### **5. Build Process (Staging/Production)**
- Builds frontend for production
- Optimizes assets and code

### **6. Database Migration**
- Connects to target database
- Runs necessary migrations
- Validates database connectivity

### **7. Service Startup**
- Starts backend server
- Starts frontend server (development) or serves static files (production)

### **8. Health Checks**
- Verifies backend API is responding
- Checks frontend accessibility
- Ensures all services are healthy

## 🌐 Network Configuration

### **Development (Local)**
```bash
# Frontend: http://localhost:5173
# Backend: http://localhost:3002
# Socket: http://localhost:3002
```

### **Network Development (Multi-device)**
```bash
# Frontend: http://192.168.1.100:5173
# Backend: http://192.168.1.100:3002
# Socket: http://192.168.1.100:3002
```

### **Production**
```bash
# Frontend: https://yourdomain.com
# Backend: https://api.yourdomain.com
# Socket: https://api.yourdomain.com
```

## 🔧 Configuration Updates

### **1. Socket.IO Connection**
The frontend now uses environment variables with fallbacks:
```javascript
const socketUrl = import.meta.env.VITE_SOCKET_URL || 
                 import.meta.env.VITE_API_BASE_URL || 
                 window.location.origin.replace(':5173', ':3002');
```

### **2. CORS Configuration**
Backend CORS now supports multiple origins:
```javascript
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000', 
  'http://localhost:8080',
  process.env.FRONTEND_URL
].filter(Boolean);
```

### **3. Database Configuration**
Database connection uses environment variables with fallbacks:
```javascript
const dbConfig = {
  host: process.env.DB_HOST || process.env.PGHOST || 'localhost',
  port: process.env.DB_PORT || process.env.PGPORT || 5432,
  database: process.env.DB_NAME || process.env.PGDATABASE || 'task_system',
  username: process.env.DB_USER || process.env.PGUSER || 'postgres',
  password: process.env.DB_PASS || process.env.PGPASSWORD || '',
  dialect: 'postgres'
};
```

## 🛠️ Manual Deployment Steps

### **1. Development Setup**
```bash
# Copy environment files
cp frontend/env.example frontend/.env.local
cp backend/env.example backend/.env

# Edit configuration files
nano frontend/.env.local
nano backend/.env

# Start development servers
./start-dev.sh
```

### **2. Staging Setup**
```bash
# Create staging environment files
cp frontend/env.example frontend/env.staging
cp backend/env.example backend/env.staging

# Edit staging configuration
nano frontend/env.staging
nano backend/env.staging

# Deploy to staging
./deploy.sh staging
```

### **3. Production Setup**
```bash
# Create production environment files
cp frontend/env.example frontend/env.production
cp backend/env.example backend/env.production

# Edit production configuration
nano frontend/env.production
nano backend/env.production

# Deploy to production
./deploy.sh production
```

## 🔍 Troubleshooting

### **Common Issues**

#### **1. Socket Connection Failed**
```bash
# Check environment variables
echo $VITE_SOCKET_URL
echo $VITE_API_BASE_URL

# Check network connectivity
curl -I http://your-backend-url:3002/api/health
```

#### **2. CORS Errors**
```bash
# Check CORS configuration
curl -H "Origin: http://your-frontend-url" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS http://your-backend-url:3002/api/health
```

#### **3. Database Connection Failed**
```bash
# Test database connection
psql -h your-db-host -p 5432 -U your-user -d your-database
```

### **Debug Commands**

#### **1. Check Environment Variables**
```bash
# Frontend
cd frontend && npm run dev -- --debug

# Backend
cd backend && NODE_ENV=development npm start
```

#### **2. Check Network Configuration**
```bash
# Test backend connectivity
curl http://your-backend-url:3002/api/health

# Test frontend connectivity
curl http://your-frontend-url
```

#### **3. Check Database Connection**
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

## 📋 Deployment Checklist

### **Pre-Deployment**
- [ ] Environment files configured
- [ ] Database credentials updated
- [ ] JWT secrets configured
- [ ] CORS origins updated
- [ ] Email configuration set (if using password reset)

### **Deployment**
- [ ] Run deployment script
- [ ] Check service health
- [ ] Verify database connectivity
- [ ] Test Socket.IO connection
- [ ] Validate CORS configuration

### **Post-Deployment**
- [ ] Test user authentication
- [ ] Verify real-time features
- [ ] Check file uploads
- [ ] Test email functionality
- [ ] Monitor error logs

## 🎯 Benefits of This Setup

### **1. Environment Isolation**
- Each environment has its own configuration
- No hardcoded IP addresses
- Easy to switch between environments

### **2. Scalability**
- Easy to add new environments
- Consistent deployment process
- Automated health checks

### **3. Security**
- Environment-specific secrets
- Proper CORS configuration
- Database isolation

### **4. Maintainability**
- Centralized configuration
- Automated deployment process
- Clear documentation

This setup ensures your application can be deployed to any environment without hardcoded configurations or IP address issues. 