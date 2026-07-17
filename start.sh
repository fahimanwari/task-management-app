#!/bin/bash
# ============================================
# 🚀 Task Manager - راه‌اندازی سریع
# ============================================
# برای اولین بار: bash start.sh --init
# برای دفعات بعد: bash start.sh
# ============================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}   🚀 Task Manager Pro - راه‌اندازی${NC}"
echo -e "${BLUE}================================================${NC}"

# ---- آزادسازی پورت‌ها ----
echo -e "${YELLOW}🔄 آزادسازی پورت‌ها...${NC}"
fuser -k 3002/tcp 2>/dev/null || true
fuser -k 5173/tcp 2>/dev/null || true
sleep 1

# ---- تابع: اولین بار (--init) ----
first_time_setup() {
    echo -e "${BLUE}📦 نصب اولین بار...${NC}"

    # نصب backend deps
    echo -e "${YELLOW}📦 نصب backend dependencies...${NC}"
    cd "$BACKEND_DIR" && npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ نصب backend ناموفق بود${NC}"; exit 1
    fi

    # ساخت database
    echo -e "${YELLOW}🗄️ ساخت database...${NC}"
    cd "$BACKEND_DIR" && node init-complete-db.js
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ ساخت database ناموفق بود${NC}"; exit 1
    fi

    # نصب frontend deps
    echo -e "${YELLOW}📦 نصب frontend dependencies...${NC}"
    cd "$FRONTEND_DIR" && npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ نصب frontend ناموفق بود${NC}"; exit 1
    fi

    # دسترسی به vite
    chmod +x "$FRONTEND_DIR/node_modules/.bin/"* 2>/dev/null || true

    echo -e "${GREEN}✅ نصب اولیه کامل شد!${NC}"
}

# ---- بررسی آرگومان --init ----
if [[ "$1" == "--init" ]]; then
    first_time_setup
fi

# ---- استارت Backend ----
echo -e "${BLUE}🔧 استارت Backend (port 3002)...${NC}"
cd "$BACKEND_DIR"
nohup node server.js > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo -e "${GREEN}✅ Backend PID: $BACKEND_PID${NC}"

# ---- انتظار برای Backend ----
echo -e "${YELLOW}⏳ انتظار برای Backend...${NC}"
for i in {1..10}; do
    sleep 1
    if curl -s http://localhost:3002/api/auth/login > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend آماده است!${NC}"
        break
    fi
    echo -n "."
done

# ---- استارت Frontend ----
echo -e "${BLUE}🎨 استارت Frontend (port 5173)...${NC}"
cd "$FRONTEND_DIR"
nohup node node_modules/vite/bin/vite.js --port 5173 > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
echo -e "${GREEN}✅ Frontend PID: $FRONTEND_PID${NC}"

sleep 3

# ---- نمایش اطلاعات ----
echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}   ✅ سیستم آماده است!${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo -e "  🌐 Frontend:    ${BLUE}http://localhost:5173${NC}"
echo -e "  🔧 Backend API: ${BLUE}http://localhost:3002${NC}"
echo ""
echo -e "  👤 ورود با:"
echo -e "     Username: ${YELLOW}su-admin${NC}"
echo -e "     Password: ${YELLOW}12345${NC}"
echo ""
echo -e "  📋 برای متوقف کردن:"
echo -e "     ${YELLOW}bash stop.sh${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo -e "  لاگ Backend:  ${BLUE}tail -f /tmp/backend.log${NC}"
echo -e "  لاگ Frontend: ${BLUE}tail -f /tmp/frontend.log${NC}"
