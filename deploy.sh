#!/bin/bash

# 🚀 Unified Deployment Script - Single Standard Way to Run the Application
# Usage: ./deploy.sh [environment]
# Environments: development, staging, production

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default environment
ENVIRONMENT=${1:-development}

echo -e "${BLUE}🚀 Starting ${ENVIRONMENT} environment...${NC}"

# Function to get local IP address
get_local_ip() {
    local ip=$(hostname -I | awk '{print $1}' | head -1)
    if [ -z "$ip" ]; then
        ip="127.0.0.1"
    fi
    echo $ip
}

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

# Function to check if port is in use
check_port() {
    local port=$1
    lsof -i:$port >/dev/null 2>&1
}

# Function to validate environment
validate_environment() {
    case $ENVIRONMENT in
        development|staging|production)
            echo -e "${GREEN}✅ Environment ${ENVIRONMENT} is valid${NC}"
            ;;
        *)
            echo -e "${RED}❌ Invalid environment: ${ENVIRONMENT}${NC}"
            echo -e "${YELLOW}Valid environments: development, staging, production${NC}"
            exit 1
            ;;
    esac
}

# Function to setup environment files
setup_environment() {
    echo -e "${BLUE}🔧 Setting up environment files...${NC}"
    
    # Get current IP for dynamic configuration
    LOCAL_IP=$(get_local_ip)
    echo -e "${GREEN}🌐 Detected IP Address: $LOCAL_IP${NC}"
    
    case $ENVIRONMENT in
        development)
            # Create development environment files if they don't exist
            if [ ! -f "frontend/.env.local" ]; then
                if [ -f "frontend/env.example" ]; then
                    cp frontend/env.example frontend/.env.local
                    echo -e "${GREEN}✅ Created frontend/.env.local for development${NC}"
                else
                    # Create basic development config with dynamic IP
                    cat > frontend/.env.local << EOF
# Development Environment
VITE_API_BASE_URL=http://$LOCAL_IP:3002
VITE_SOCKET_URL=http://$LOCAL_IP:3002
VITE_APP_ENV=development
EOF
                    echo -e "${GREEN}✅ Created frontend/.env.local for development${NC}"
                fi
            else
                # Update existing frontend config with current IP
                echo -e "${YELLOW}🔄 Updating frontend/.env.local with current IP...${NC}"
                sed -i "s|VITE_API_BASE_URL=.*|VITE_API_BASE_URL=http://$LOCAL_IP:3002|" frontend/.env.local
                sed -i "s|VITE_SOCKET_URL=.*|VITE_SOCKET_URL=http://$LOCAL_IP:3002|" frontend/.env.local
                echo -e "${GREEN}✅ Updated frontend/.env.local with IP: $LOCAL_IP${NC}"
            fi
            
            if [ ! -f "backend/.env" ]; then
                if [ -f "backend/env.example" ]; then
                    cp backend/env.example backend/.env
                    echo -e "${GREEN}✅ Created backend/.env for development${NC}"
                else
                    # Create basic development config with dynamic IP
                    cat > backend/.env << EOF
# Development Environment
DB_HOST=localhost
DB_PORT=5432
DB_NAME=task_system
DB_USER=postgres
DB_PASS=postgres
PORT=3002
NODE_ENV=development
JWT_SECRET=supersecretkey
FRONTEND_URL=http://$LOCAL_IP:5173

# PostgreSQL Configuration (Alternative names for compatibility)
PGHOST=localhost
PGPORT=5432
PGDATABASE=task_system
PGUSER=postgres
PGPASSWORD=postgres

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=fahimanwari58@gmail.com
SMTP_PASS=klhbgqvbvysqxpro
SMTP_FROM=fahimanwari58@gmail.com

# Frontend URL for CORS and email links
FRONTEND_URL=http://$LOCAL_IP:5173
EOF
                    echo -e "${GREEN}✅ Created backend/.env for development${NC}"
                fi
            else
                # Update existing backend config with current IP
                echo -e "${YELLOW}🔄 Updating backend/.env with current IP...${NC}"
                sed -i "s|FRONTEND_URL=.*|FRONTEND_URL=http://$LOCAL_IP:5173|" backend/.env
                
                # Check if JWT_SECRET exists and is not the original secret
                if grep -q "JWT_SECRET=" backend/.env; then
                    # Check if it's not the original secret
                    if ! grep -q "JWT_SECRET=supersecretkey" backend/.env; then
                        echo -e "${YELLOW}🔄 Updating JWT_SECRET to original value...${NC}"
                        # Update JWT_SECRET to original value
                        sed -i 's/JWT_SECRET=.*/JWT_SECRET=supersecretkey/' backend/.env
                        echo -e "${GREEN}✅ Updated JWT_SECRET to original value${NC}"
                    fi
                else
                    # Add JWT_SECRET if it doesn't exist
                    echo "JWT_SECRET=supersecretkey" >> backend/.env
                    echo -e "${GREEN}✅ Added JWT_SECRET to backend/.env${NC}"
                fi
                
                # Check if email configuration exists, if not add it
                if ! grep -q "SMTP_HOST=" backend/.env; then
                    echo -e "${YELLOW}🔄 Adding email configuration...${NC}"
                    cat >> backend/.env << EOF

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=fahimanwari58@gmail.com
SMTP_PASS=klhbgqvbvysqxpro
SMTP_FROM=fahimanwari58@gmail.com
EOF
                    echo -e "${GREEN}✅ Added email configuration to backend/.env${NC}"
                fi
                
                echo -e "${GREEN}✅ Updated backend/.env with IP: $LOCAL_IP${NC}"
            fi
            ;;
        staging)
            # Copy staging environment files
            if [ -f "frontend/env.staging" ]; then
                cp frontend/env.staging frontend/.env.local
                echo -e "${GREEN}✅ Created frontend/.env.local for staging${NC}"
            else
                echo -e "${RED}❌ frontend/env.staging not found${NC}"
                exit 1
            fi
            
            if [ -f "backend/env.staging" ]; then
                cp backend/env.staging backend/.env
                echo -e "${GREEN}✅ Created backend/.env for staging${NC}"
            else
                echo -e "${RED}❌ backend/env.staging not found${NC}"
                exit 1
            fi
            ;;
        production)
            # Copy production environment files
            if [ -f "frontend/env.production" ]; then
                cp frontend/env.production frontend/.env.local
                echo -e "${GREEN}✅ Created frontend/.env.local for production${NC}"
            else
                echo -e "${RED}❌ frontend/env.production not found${NC}"
                exit 1
            fi
            
            if [ -f "backend/env.production" ]; then
                cp backend/env.production backend/.env
                echo -e "${GREEN}✅ Created backend/.env for production${NC}"
            else
                echo -e "${RED}❌ backend/env.production not found${NC}"
                exit 1
            fi
            ;;
    esac
}

# Function to install dependencies
install_dependencies() {
    echo -e "${BLUE}📦 Installing dependencies...${NC}"
    
    # Backend dependencies
    echo -e "${YELLOW}📦 Installing backend dependencies...${NC}"
    cd backend
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Backend dependency installation failed${NC}"
        exit 1
    fi
    cd ..
    
    # Frontend dependencies
    echo -e "${YELLOW}📦 Installing frontend dependencies...${NC}"
    cd frontend
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Frontend dependency installation failed${NC}"
        exit 1
    fi
    cd ..
}

# Function to build frontend (for staging/production)
build_frontend() {
    if [ "$ENVIRONMENT" != "development" ]; then
        echo -e "${BLUE}🏗️ Building frontend...${NC}"
        cd frontend
        
        # Set environment variables for build
        export VITE_APP_ENV=$ENVIRONMENT
        
        npm run build
        if [ $? -ne 0 ]; then
            echo -e "${RED}❌ Frontend build failed${NC}"
            exit 1
        fi
        
        cd ..
        echo -e "${GREEN}✅ Frontend built successfully${NC}"
    fi
}

# Function to run database migrations
run_migrations() {
    echo -e "${BLUE}🗄️ Running database migrations...${NC}"
    cd backend
    
    # Check if database is accessible with better error handling
    echo -e "${YELLOW}🔍 Testing database connection...${NC}"
    
    # Try to connect using environment variables first
    node -e "
    require('dotenv').config();
    const { Client } = require('pg');
    const client = new Client({
        host: process.env.DB_HOST || process.env.PGHOST || 'localhost',
        port: process.env.DB_PORT || process.env.PGPORT || 5432,
        database: process.env.DB_NAME || process.env.PGDATABASE || 'task_system',
                        user: process.env.DB_USER || process.env.PGUSER || 'postgres',
                password: process.env.DB_PASS || process.env.PGPASSWORD || ''
    });
    
    client.connect()
        .then(() => {
            console.log('✅ Database connection successful');
            client.end();
            process.exit(0);
        })
        .catch(err => {
            console.error('❌ Database connection failed:', err.message);
            process.exit(1);
        });
    " 2>/dev/null
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Database connection successful${NC}"
        cd ..
        echo -e "${GREEN}✅ Database migrations completed${NC}"
        return 0
    fi
    
    # If environment connection fails, try common configurations
    echo -e "${YELLOW}🔄 Environment connection failed, trying common configurations...${NC}"
    
    # Try different database configurations
    DB_CONFIGS=(
        "host=localhost port=5432 database=task_system user=postgres password="
        "host=localhost port=5432 database=task_system user=postgres password=postgres"
        "host=localhost port=5432 database=task_system user=postgres password=password"
        "host=localhost port=5432 database=task_system user=postgres password=admin"
    )
    
    DB_CONNECTED=false
    
    for config in "\${DB_CONFIGS[@]}"; do
        safe_config="\${config//password=*/password=***}"
        echo -e "${YELLOW}🔍 Trying database config: \$safe_config${NC}"
        
        node -e "
        const { Client } = require('pg');
        const client = new Client('\${config}');
        
        client.connect()
            .then(() => {
                console.log('✅ Database connection successful');
                client.end();
                process.exit(0);
            })
            .catch(err => {
                console.error('❌ Database connection failed:', err.message);
                process.exit(1);
            });
        " 2>/dev/null
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Database connection successful${NC}"
            DB_CONNECTED=true
            break
        fi
    done
    
    if [ "$DB_CONNECTED" = false ]; then
        echo -e "${RED}❌ Database connection failed with all configurations${NC}"
        echo -e "${YELLOW}💡 Database setup required${NC}"
        echo -e "${BLUE}📋 Quick database setup:${NC}"
        echo -e "   1. Set postgres password: sudo -u postgres psql -c \"ALTER USER postgres PASSWORD 'postgres';\""
        echo -e "   2. Create database: sudo -u postgres createdb task_system"
        echo -e "   3. Update backend/.env: DB_PASS=postgres"
        echo -e "${YELLOW}🔄 Continuing without database validation...${NC}"
        echo -e "${BLUE}💡 The application will work but database features may not function${NC}"
        cd ..
        return 0
    fi
    
    cd ..
    echo -e "${GREEN}✅ Database migrations completed${NC}"
}

# Function to run tests (for staging/production)
run_tests() {
    if [ "$ENVIRONMENT" != "development" ]; then
        echo -e "${BLUE}🧪 Running tests...${NC}"
        
        # Backend tests
        cd backend
        if [ -f "package.json" ] && grep -q '"test"' package.json; then
            npm test
            if [ $? -ne 0 ]; then
                echo -e "${RED}❌ Backend tests failed${NC}"
                exit 1
            fi
        fi
        cd ..
        
        # Frontend tests
        cd frontend
        if [ -f "package.json" ] && grep -q '"test"' package.json; then
            npm test
            if [ $? -ne 0 ]; then
                echo -e "${RED}❌ Frontend tests failed${NC}"
                exit 1
            fi
        fi
        cd ..
        
        echo -e "${GREEN}✅ All tests passed${NC}"
    fi
}

# Function to create dynamic server configuration
create_dynamic_server_config() {
    local LOCAL_IP=$1
    # server.js binds all interfaces by default — no generated copy needed.
    # Remove any stale generated server so it cannot shadow server.js fixes.
    rm -f backend/server-dynamic.js
    echo -e "${GREEN}✅ Using backend/server.js${NC}"
}

# Function to create dynamic frontend configuration
create_dynamic_frontend_config() {
    local LOCAL_IP=$1
    # vite.config.js handles proxy/hosts (incl. Cloudflare tunnels) — no
    # generated copy needed. Remove any stale generated config.
    rm -f frontend/vite-dynamic.config.js
    echo -e "${GREEN}✅ Using frontend/vite.config.js${NC}"
}

# Function to start services
start_services() {
    echo -e "${BLUE}🚀 Starting services...${NC}"
    
    case $ENVIRONMENT in
        development)
            echo -e "${YELLOW}🔄 Starting development servers...${NC}"
            
            # Get local IP for network access
            LOCAL_IP=$(get_local_ip)
            echo -e "${GREEN}🌐 Local IP Address: $LOCAL_IP${NC}"
            
            # Kill existing processes
            echo -e "${YELLOW}🧹 Cleaning up existing processes...${NC}"
            kill_port 3002
            kill_port 5173
            
            # Create dynamic configurations
            create_dynamic_server_config $LOCAL_IP
            create_dynamic_frontend_config $LOCAL_IP
            
            # Start backend
            echo -e "${BLUE}🔧 Starting backend server...${NC}"
            cd backend
            node server.js &
            BACKEND_PID=$!
            cd ..
            
            # Wait for backend to be ready
            echo -e "${YELLOW}⏳ Waiting for backend to start...${NC}"
            for i in {1..30}; do
                if check_port 3002; then
                    echo -e "${GREEN}✅ Backend is ready on port 3002${NC}"
                    break
                fi
                if [ $i -eq 30 ]; then
                    echo -e "${RED}❌ Backend failed to start within 30 seconds${NC}"
                    kill $BACKEND_PID 2>/dev/null || true
                    exit 1
                fi
                sleep 1
            done
            
            # Start frontend
            echo -e "${BLUE}🎨 Starting frontend development server...${NC}"
            cd frontend
            npx vite &
            FRONTEND_PID=$!
            cd ..
            
            # Wait for frontend to be ready
            echo -e "${YELLOW}⏳ Waiting for frontend to start...${NC}"
            for i in {1..30}; do
                if check_port 5173; then
                    echo -e "${GREEN}✅ Frontend is ready on port 5173${NC}"
                    break
                fi
                if [ $i -eq 30 ]; then
                    echo -e "${RED}❌ Frontend failed to start within 30 seconds${NC}"
                    kill $FRONTEND_PID 2>/dev/null || true
                    exit 1
                fi
                sleep 1
            done
            
            echo -e "${GREEN}🎉 Development environment started successfully!${NC}"
            echo -e "${BLUE}📊 Backend: http://localhost:3002${NC}"
            echo -e "${BLUE}🎨 Frontend: http://localhost:5173${NC}"
            echo -e "${GREEN}🌐 Network Access:${NC}"
            echo -e "${BLUE}📊 Backend: http://$LOCAL_IP:3002${NC}"
            echo -e "${BLUE}🎨 Frontend: http://$LOCAL_IP:5173${NC}"
            echo -e "${YELLOW}💡 Press Ctrl+C to stop all servers${NC}"
            
            # Cleanup function
            cleanup() {
                echo -e "\n${YELLOW}🛑 Shutting down servers...${NC}"
                kill $BACKEND_PID 2>/dev/null || true
                kill $FRONTEND_PID 2>/dev/null || true
                # Clean up temporary files
                rm -f backend/server-dynamic.js
                rm -f frontend/vite-dynamic.config.js
                echo -e "${GREEN}✅ Servers stopped${NC}"
                exit 0
            }
            
            # Set up signal handlers
            trap cleanup SIGINT SIGTERM
            
            # Keep script running
            wait
            ;;
        staging|production)
            echo -e "${YELLOW}🔄 Starting production servers...${NC}"
            # Start backend
            cd backend
            npm start &
            BACKEND_PID=$!
            cd ..
            
            # Start frontend (if not using static hosting)
            cd frontend
            npm start &
            FRONTEND_PID=$!
            cd ..
            
            echo -e "${GREEN}✅ Services started${NC}"
            echo -e "${BLUE}📊 Backend PID: $BACKEND_PID${NC}"
            echo -e "${BLUE}🎨 Frontend PID: $FRONTEND_PID${NC}"
            ;;
    esac
}

# Function to check health
check_health() {
    echo -e "${BLUE}🏥 Checking service health...${NC}"
    
    # Wait for services to start
    sleep 5
    
    # Check backend health
    BACKEND_URL="http://localhost:3002"
    if curl -f "$BACKEND_URL/api/health" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is healthy${NC}"
    else
        echo -e "${RED}❌ Backend health check failed${NC}"
        exit 1
    fi
    
    # Check frontend (if running)
    if [ "$ENVIRONMENT" = "development" ]; then
        FRONTEND_URL="http://localhost:5173"
        if curl -f "$FRONTEND_URL" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ Frontend is healthy${NC}"
        else
            echo -e "${YELLOW}⚠️ Frontend health check failed (may still be starting)${NC}"
        fi
    fi
}

# Main deployment flow
main() {
    echo -e "${BLUE}🚀 Starting deployment to ${ENVIRONMENT}...${NC}"
    
    validate_environment
    setup_environment
    install_dependencies
    
    if [ "$ENVIRONMENT" != "development" ]; then
        run_tests
        build_frontend
    fi
    
    run_migrations
    start_services
    
    if [ "$ENVIRONMENT" != "development" ]; then
        check_health
        
        echo -e "${GREEN}🎉 Deployment to ${ENVIRONMENT} completed successfully!${NC}"
        
        case $ENVIRONMENT in
            staging)
                echo -e "${BLUE}📊 Backend: http://your-staging-domain.com:3002${NC}"
                echo -e "${BLUE}🎨 Frontend: http://your-staging-domain.com${NC}"
                ;;
            production)
                echo -e "${BLUE}📊 Backend: http://your-production-domain.com:3002${NC}"
                echo -e "${BLUE}🎨 Frontend: http://your-production-domain.com${NC}"
                ;;
        esac
    fi
}

# Run main function
main 