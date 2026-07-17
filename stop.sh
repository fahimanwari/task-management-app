#!/bin/bash
# متوقف کردن سرورها
echo "🛑 متوقف کردن سرورها..."
fuser -k 3002/tcp 2>/dev/null && echo "✅ Backend متوقف شد" || echo "Backend در حال اجرا نبود"
fuser -k 5173/tcp 2>/dev/null && echo "✅ Frontend متوقف شد" || echo "Frontend در حال اجرا نبود"
echo "✅ همه سرورها متوقف شدند"
