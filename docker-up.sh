#!/bin/bash
# ═══════════════════════════════════════════════════════════════
#  docker-up.sh — بالا آوردن کل سیستم با Docker
#  استفاده: bash docker-up.sh
# ═══════════════════════════════════════════════════════════════
set -e

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; CYAN='\033[0;36m'; NC='\033[0m'
cd "$(dirname "${BASH_SOURCE[0]}")"

if ! command -v docker >/dev/null; then
    echo -e "${RED}✗ Docker نصب نیست. اول Docker را نصب کنید:${NC}"
    echo "  curl -fsSL https://get.docker.com | sh"
    exit 1
fi

if [ ! -f .env ]; then
    echo -e "${RED}✗ فایل .env پیدا نشد — این فایل شامل رمزها و پورت است.${NC}"
    exit 1
fi

APP_PORT=$(grep -E '^APP_PORT=' .env | cut -d= -f2)
APP_PORT=${APP_PORT:-8080}

echo -e "${YELLOW}🐳 ساخت و اجرای کانتینرها...${NC}"
docker compose up -d --build

echo -e "${YELLOW}⏳ منتظر آماده شدن سرویس‌ها...${NC}"
for i in $(seq 1 60); do
    if wget -qO- "http://localhost:${APP_PORT}/api/health" 2>/dev/null | grep -q ok; then
        break
    fi
    sleep 2
done

if wget -qO- "http://localhost:${APP_PORT}/api/health" 2>/dev/null | grep -q ok; then
    IP=$(hostname -I 2>/dev/null | awk '{print $1}')
    echo ""
    echo -e "${GREEN}✅ سیستم بالا آمد!${NC}"
    echo -e "   ${CYAN}روی همین دستگاه:${NC}  http://localhost:${APP_PORT}"
    [ -n "$IP" ] && echo -e "   ${CYAN}از داخل شبکه:${NC}    http://${IP}:${APP_PORT}"
    echo ""
    echo -e "   وضعیت:      docker compose ps"
    echo -e "   لاگ‌ها:      docker compose logs -f"
    echo -e "   خاموش کردن: bash docker-down.sh"
else
    echo -e "${RED}✗ سرویس‌ها هنوز آماده نیستند. لاگ را ببینید:${NC}"
    echo "  docker compose logs backend"
    exit 1
fi
