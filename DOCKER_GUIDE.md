# 🐳 راهنمای استقرار با Docker

سیستم مدیریت تسک — آماده انتقال به هر سرور لینوکسی.

## معماری

```
مرورگر ──→ :8080 ┌─────────────┐
                  │  frontend   │  nginx: فایل‌های React + reverse proxy
                  │  (nginx)    │
                  └──────┬──────┘
                         │ /api ، /uploads ، /socket.io
                  ┌──────▼──────┐
                  │  backend    │  Node.js + Express + Socket.IO (داخلی)
                  └──────┬──────┘
                  ┌──────▼──────┐
                  │  db         │  PostgreSQL 18 (داخلی — از بیرون بسته)
                  └─────────────┘
```

فقط پورت فرانت (پیش‌فرض **8080**) به بیرون باز است. backend و دیتابیس فقط داخل شبکه Docker در دسترس‌اند.

## اجرا روی همین دستگاه (تست)

```bash
bash docker-up.sh        # ساخت + اجرا + انتظار تا آماده شدن
# مرورگر: http://localhost:8080

bash docker-down.sh      # خاموش کردن (داده‌ها حفظ می‌شوند)
```

## انتقال به سرور

1. **روی سرور Docker نصب کنید** (اگر نیست):
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```

2. **پوشه پروژه را به سرور کپی کنید** (مثلاً با scp یا rsync):
   ```bash
   rsync -av --exclude node_modules --exclude backend/node_modules \
         --exclude frontend/node_modules \
         ./ user@SERVER_IP:/opt/task-system/
   ```
   > پوشه `backend/uploads` (عکس‌ها و ضمیمه‌ها) و `db/init/01-init.sql` (دیتابیس فعلی شما: کاربران، پروژه‌ها، تسک‌ها) همراه پروژه منتقل می‌شوند.

3. **روی سرور**:
   ```bash
   cd /opt/task-system
   bash docker-up.sh
   ```

4. مرورگر: `http://SERVER_IP:8080` — با همان کاربران فعلی (su-admin و بقیه) وارد شوید.

## تنظیمات (فایل `.env`)

| متغیر | توضیح |
|---|---|
| `APP_PORT` | پورت وب (پیش‌فرض 8080؛ برای پورت 80 مقدار را 80 کنید) |
| `POSTGRES_PASSWORD` | رمز دیتابیس داخلی (تصادفی تولید شده) |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | کلیدهای امنیتی توکن (تصادفی تولید شده) |
| `COOKIE_SECURE` | روی HTTP معمولی `false`؛ اگر HTTPS راه انداختید `true` |
| `SMTP_*` | تنظیمات ایمیل (اختیاری) |

> ⚠️ فایل `.env` شامل رمز است — آن را جای عمومی (مثل GitHub) نگذارید.

## دستورات مفید

```bash
docker compose ps                 # وضعیت سرویس‌ها
docker compose logs -f backend    # لاگ زنده بکند
docker compose restart backend    # ری‌استارت یک سرویس
docker compose up -d --build      # اعمال تغییرات کد (rebuild)
docker compose down               # خاموش (داده‌ها می‌مانند)
docker compose down -v            # ⚠️ خاموش + پاک کردن دیتابیس!
```

## پشتیبان‌گیری روی سرور

```bash
# دیتابیس
docker exec task_db pg_dump -U postgres task_system > backup-$(date +%F).sql

# فایل‌های آپلودی
tar czf uploads-$(date +%F).tar.gz backend/uploads
```

## بازگردانی پشتیبان

```bash
cat backup-2026-07-12.sql | docker exec -i task_db psql -U postgres -d task_system
```

## نکته‌ها

- **داده‌های اولیه**: فایل `db/init/01-init.sql` فقط بار اولِ ساخت دیتابیس اجرا می‌شود (volume خالی). برای شروع از صفر: `docker compose down -v` و دوباره `bash docker-up.sh`.
- **حالت توسعه (لوکال)** همچنان با `bash deploy.sh` / `bash start-dev.sh` کار می‌کند و ربطی به Docker ندارد.
- **HTTPS**: اگر دامنه دارید، ساده‌ترین راه گذاشتن یک Caddy یا certbot+nginx روی سرور جلوی پورت 8080 است؛ بعد `COOKIE_SECURE=true` کنید.
