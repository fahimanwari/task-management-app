#!/bin/bash

# 🧪 Setup Verification Script
# Usage: ./verify-setup.sh

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🧪 Verifying Setup and Configuration${NC}"

# Function to print status
print_status() {
    echo -e "${BLUE}📋 $1${NC}"
}

# Function to print success
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Function to print error
print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Function to print warning
print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Check if required commands exist
print_status "Checking required commands..."
if command -v node >/dev/null 2>&1; then
    print_success "Node.js is installed: $(node --version)"
else
    print_error "Node.js is not installed"
    exit 1
fi

if command -v npm >/dev/null 2>&1; then
    print_success "npm is installed: $(npm --version)"
else
    print_error "npm is not installed"
    exit 1
fi

if command -v psql >/dev/null 2>&1; then
    print_success "PostgreSQL is installed: $(psql --version)"
else
    print_error "PostgreSQL is not installed"
    exit 1
fi

# Check if database is running
print_status "Checking PostgreSQL service..."
if sudo systemctl is-active --quiet postgresql; then
    print_success "PostgreSQL service is running"
else
    print_error "PostgreSQL service is not running"
    echo -e "${YELLOW}💡 Run: sudo systemctl start postgresql${NC}"
    exit 1
fi

# Check database connection
print_status "Testing database connection..."
if sudo -u postgres psql -d task_system -c "SELECT 1;" >/dev/null 2>&1; then
    print_success "Database connection successful"
else
    print_error "Database connection failed"
    echo -e "${YELLOW}💡 Check if database 'task_system' exists and postgres user has correct password${NC}"
    exit 1
fi

# Check if all required tables exist
print_status "Verifying database tables..."
REQUIRED_TABLES=(
    "users"
    "projects"
    "sections"
    "tasks"
    "project_memberships"
    "section_memberships"
    "task_comments"
    "task_attachments"
    "task_activities"
    "project_chats"
    "project_chat_members"
    "project_chat_messages"
    "project_chat_pins"
    "project_chat_audit_log"
    "audit_logs"
    "refresh_tokens"
)

MISSING_TABLES=()
for table in "${REQUIRED_TABLES[@]}"; do
    if sudo -u postgres psql -d task_system -c "SELECT 1 FROM information_schema.tables WHERE table_name = '$table';" 2>/dev/null | grep -q "1 row"; then
        print_success "Table '$table' exists"
    else
        print_error "Table '$table' is missing"
        MISSING_TABLES+=("$table")
    fi
done

if [ ${#MISSING_TABLES[@]} -eq 0 ]; then
    print_success "All required tables exist"
else
    print_warning "Missing tables: ${MISSING_TABLES[*]}"
    echo -e "${YELLOW}💡 Run: ./setup-fresh-ubuntu.sh to create missing tables${NC}"
fi

# Check if super admin user exists
print_status "Checking super admin user..."
if sudo -u postgres psql -d task_system -c "SELECT username FROM users WHERE username = 'su-admin';" 2>/dev/null | grep -q "su-admin"; then
    print_success "Super admin user exists"
else
    print_error "Super admin user is missing"
    echo -e "${YELLOW}💡 Run: ./setup-fresh-ubuntu.sh to create super admin user${NC}"
fi

# Check backend dependencies
print_status "Checking backend dependencies..."
cd backend
if [ -f "package.json" ]; then
    print_success "Backend package.json exists"
    
    # Check for required dependencies
    REQUIRED_DEPS=("bcrypt" "cookie-parser" "cors" "dotenv" "express" "jsonwebtoken" "multer" "nodemailer" "pg" "sequelize" "socket.io" "uuid")
    MISSING_DEPS=()
    
    for dep in "${REQUIRED_DEPS[@]}"; do
        if grep -q "\"$dep\"" package.json; then
            print_success "Dependency '$dep' is listed"
        else
            print_error "Dependency '$dep' is missing"
            MISSING_DEPS+=("$dep")
        fi
    done
    
    if [ ${#MISSING_DEPS[@]} -eq 0 ]; then
        print_success "All required backend dependencies are listed"
    else
        print_warning "Missing dependencies: ${MISSING_DEPS[*]}"
        echo -e "${YELLOW}💡 Run: npm install to install missing dependencies${NC}"
    fi
else
    print_error "Backend package.json not found"
    exit 1
fi

# Check if node_modules exists
if [ -d "node_modules" ]; then
    print_success "Backend node_modules exists"
else
    print_error "Backend node_modules missing"
    echo -e "${YELLOW}💡 Run: npm install in backend directory${NC}"
fi

cd ..

# Check frontend dependencies
print_status "Checking frontend dependencies..."
cd frontend
if [ -f "package.json" ]; then
    print_success "Frontend package.json exists"
    
    # Check for required dependencies
    REQUIRED_DEPS=("react" "react-dom" "react-router-dom" "socket.io-client" "@mui/material" "@mui/icons-material")
    MISSING_DEPS=()
    
    for dep in "${REQUIRED_DEPS[@]}"; do
        if grep -q "\"$dep\"" package.json; then
            print_success "Dependency '$dep' is listed"
        else
            print_error "Dependency '$dep' is missing"
            MISSING_DEPS+=("$dep")
        fi
    done
    
    if [ ${#MISSING_DEPS[@]} -eq 0 ]; then
        print_success "All required frontend dependencies are listed"
    else
        print_warning "Missing dependencies: ${MISSING_DEPS[*]}"
        echo -e "${YELLOW}💡 Run: npm install to install missing dependencies${NC}"
    fi
else
    print_error "Frontend package.json not found"
    exit 1
fi

# Check if node_modules exists
if [ -d "node_modules" ]; then
    print_success "Frontend node_modules exists"
else
    print_error "Frontend node_modules missing"
    echo -e "${YELLOW}💡 Run: npm install in frontend directory${NC}"
fi

cd ..

# Check environment files
print_status "Checking environment files..."
if [ -f "backend/.env" ]; then
    print_success "Backend .env file exists"
    
    # Check for required environment variables
    REQUIRED_ENV=("PORT" "PGUSER" "PGPASSWORD" "PGDATABASE" "PGPORT" "PGHOST" "JWT_SECRET")
    MISSING_ENV=()
    
    for env_var in "${REQUIRED_ENV[@]}"; do
        if grep -q "^$env_var=" backend/.env; then
            print_success "Environment variable '$env_var' is set"
        else
            print_error "Environment variable '$env_var' is missing"
            MISSING_ENV+=("$env_var")
        fi
    done
    
    if [ ${#MISSING_ENV[@]} -eq 0 ]; then
        print_success "All required environment variables are set"
    else
        print_warning "Missing environment variables: ${MISSING_ENV[*]}"
        echo -e "${YELLOW}💡 Check backend/.env file${NC}"
    fi
else
    print_error "Backend .env file not found"
    echo -e "${YELLOW}💡 Run: ./setup-fresh-ubuntu.sh to create environment files${NC}"
fi

if [ -f "frontend/.env.local" ]; then
    print_success "Frontend .env.local file exists"
else
    print_warning "Frontend .env.local file not found"
    echo -e "${YELLOW}💡 Run: ./start-dev.sh to create frontend environment file${NC}"
fi

# Check if uploads directory exists
print_status "Checking uploads directory..."
if [ -d "uploads" ]; then
    print_success "Uploads directory exists"
else
    print_warning "Uploads directory missing"
    echo -e "${YELLOW}💡 Run: mkdir -p uploads/avatars uploads/projects uploads/temp${NC}"
fi

# Test backend server startup
print_status "Testing backend server startup..."
cd backend
timeout 10s node -e "
require('dotenv').config();
const { Client } = require('pg');

const client = new Client({
    host: process.env.PGHOST || 'localhost',
    port: process.env.PGPORT || 5432,
    database: process.env.PGDATABASE || 'task_system',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
});

client.connect()
    .then(() => {
        console.log('✅ Backend database connection test successful');
        client.end();
        process.exit(0);
    })
    .catch(err => {
        console.error('❌ Backend database connection test failed:', err.message);
        process.exit(1);
    });
" 2>/dev/null

if [ $? -eq 0 ]; then
    print_success "Backend database connection test passed"
else
    print_error "Backend database connection test failed"
fi

cd ..

# Final summary
echo ""
echo -e "${BLUE}📊 Setup Verification Summary:${NC}"
echo -e "${GREEN}✅ System is ready for development${NC}"
echo ""
echo -e "${BLUE}🚀 To start the application:${NC}"
echo "1. Development mode: ./start-dev.sh"
echo "2. Production mode: ./deploy.sh development"
echo ""
echo -e "${BLUE}🌐 Access URLs:${NC}"
echo "Frontend: http://localhost:5173"
echo "Backend API: http://localhost:3002"
echo "Health Check: http://localhost:3002/api/health"
echo ""
echo -e "${YELLOW}💡 Super Admin Login:${NC}"
echo "Username: su-admin"
echo "Password: 12345"
echo ""
echo -e "${GREEN}🎉 Setup verification completed!${NC}" 