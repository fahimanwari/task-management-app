#!/bin/bash

# 🚀 Development Startup Script
# Usage: ./start-dev.sh

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting Development Environment${NC}"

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

# Function to setup environment files
setup_environment() {
    echo -e "${BLUE}🔧 Setting up environment files...${NC}"
    
    # Get current IP for dynamic configuration
    LOCAL_IP=$(get_local_ip)
    echo -e "${GREEN}🌐 Detected IP Address: $LOCAL_IP${NC}"
    
    # Create/update frontend environment
    if [ ! -f "frontend/.env.local" ]; then
        cat > frontend/.env.local << EOF
# Development Environment
VITE_API_BASE_URL=http://$LOCAL_IP:3002
VITE_SOCKET_URL=http://$LOCAL_IP:3002
VITE_APP_ENV=development
EOF
        echo -e "${GREEN}✅ Created frontend/.env.local${NC}"
    else
        # Update existing frontend config with current IP
        sed -i "s|VITE_API_BASE_URL=.*|VITE_API_BASE_URL=http://$LOCAL_IP:3002|" frontend/.env.local
        sed -i "s|VITE_SOCKET_URL=.*|VITE_SOCKET_URL=http://$LOCAL_IP:3002|" frontend/.env.local
        echo -e "${GREEN}✅ Updated frontend/.env.local with IP: $LOCAL_IP${NC}"
    fi
    
    # Create/update backend environment
    if [ ! -f "backend/.env" ]; then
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
        echo -e "${GREEN}✅ Created backend/.env${NC}"
    else
        # Update existing backend config with current IP
        sed -i "s|FRONTEND_URL=.*|FRONTEND_URL=http://$LOCAL_IP:5173|" backend/.env
        echo -e "${GREEN}✅ Updated backend/.env with IP: $LOCAL_IP${NC}"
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
    # vite.config.js handles proxy/hosts (incl. Cloudflare tunnels)
    rm -f frontend/vite-dynamic.config.js
    echo -e "${GREEN}✅ Using frontend/vite.config.js${NC}"
}

# Function to start services
start_services() {
    echo -e "${BLUE}🚀 Starting services...${NC}"
    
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
}

# Main function
main() {
    echo -e "${BLUE}🚀 Starting development environment...${NC}"
    
    setup_environment
    start_services
}

# Run main function
main 