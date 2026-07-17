# Implementation Plan

## Overview

این برنامه پیاده‌سازی ۱۳ باگ شناسایی‌شده در اپلیکیشن مدیریت وظایف را پوشش می‌دهد.
وظایف بر اساس متدولوژی شرط باگ (Bug Condition) سازماندهی شده‌اند:

۱. **اکتشاف** — تست‌های property-based قبل از فیکس برای تأیید وجود باگ‌ها
۲. **حفظ رفتار** — تست‌های preservation قبل از فیکس برای baseline
۳. **پیاده‌سازی** — رفع باگ‌ها به ترتیب اولویت (بحرانی → امنیتی → عملکردی → کیفیت کد)
۴. **ایست بازرسی** — اطمینان از pass بودن همه تست‌ها

## Tasks

---

## ۱. تست اکتشافی شرط باگ (قبل از فیکس)

- [ ] 1. نوشتن تست اکتشافی شرط باگ برای باگ‌های بحرانی
  - **Property 1: Bug Condition** - باگ‌های بحرانی اولویت ۱
  - **مهم**: این تست‌ها را قبل از پیاده‌سازی هر فیکسی بنویسید
  - **هدف**: تأیید وجود باگ‌ها روی کد اصلاح‌نشده
  - **CRITICAL**: این تست‌ها باید روی کد اصلاح‌نشده FAIL شوند — شکست تست، وجود باگ را تأیید می‌کند
  - **DO NOT** هنگام شکست تست، کد را اصلاح کنید
  - **رویکرد PBT محدود**: برای باگ‌های قطعی، تست را روی حالت‌های مشخص ناموفق محدود کنید
  - **باگ ۱**: ایجاد وظیفه با `assigned_to` مقدار معتبر → انتظار: خطای `MODULE_NOT_FOUND` در لاگ، ایمیل ارسال نمی‌شود
  - **باگ ۲**: فراخوانی `removeUserFromSection` با کاربری که ایمیل دارد → انتظار: `ReferenceError: sectionName is not defined`
  - **باگ ۳**: ارسال `{ taskIds: ["id1", "id2", "id3"] }` → پاسخ `200 OK` بدون هیچ تغییری در DB، بارگذاری مجدد ترتیب را نشان نمی‌دهد
  - **باگ ۴**: شبیه‌سازی خطای DB در `getTasksBySection` → اتصال `pg.Client` بسته نمی‌شود
  - تست‌ها را اجرا کنید و counterexample‌های یافته‌شده را مستند کنید
  - **نتیجه مورد انتظار**: همه تست‌ها FAIL شوند (این صحیح است — وجود باگ را تأیید می‌کند)
  - وقتی تست نوشته، اجرا و شکست مستند شد، وظیفه را کامل علامت بزنید
  - _Requirements: 1.1, 1.3, 1.5, 1.7_

---

## ۲. تست‌های حفظ رفتار (قبل از فیکس)

- [ ] 2. نوشتن تست‌های property-based برای حفظ رفتار (قبل از پیاده‌سازی فیکس)
  - **Property 2: Preservation** - رفتارهای موجود که نباید تغییر کنند
  - **مهم**: متدولوژی observation-first را رعایت کنید
  - **مشاهده**: `createTask` بدون `assigned_to` → هیچ تلاشی برای ارسال ایمیل نمی‌کند
  - **مشاهده**: آرایه `taskIds` خالی → پاسخ `400` برمی‌گرداند
  - **مشاهده**: اتصالات موفق DB → پاسخ صحیح برمی‌گردانند و اتصال بسته می‌شود
  - **مشاهده**: `JWT_SECRET` تنظیم شده → توکن‌ها صادر و اعتبارسنجی می‌شوند
  - Property-based test بنویسید: برای همه ورودی‌های بدون `assigned_to`، هیچ تلاشی برای ایمیل نمی‌شود
  - Property-based test بنویسید: برای همه `taskIds` خالی، پاسخ همیشه `400` است
  - Property-based test بنویسید: عملیات DB موفق همیشه اتصال را می‌بندد
  - تست‌ها را روی کد اصلاح‌نشده اجرا کنید
  - **نتیجه مورد انتظار**: همه تست‌های preservation PASS شوند (baseline رفتار را تأیید می‌کند)
  - وقتی تست‌ها نوشته، اجرا و روی کد اصلاح‌نشده pass شدند، وظیفه را کامل علامت بزنید
  - _Requirements: 3.1, 3.2, 3.5, 3.6, 3.7_

---

## ۳. رفع باگ‌های بحرانی (اولویت ۱)

- [ ] 3. رفع باگ‌های بحرانی اولویت ۱

  - [ ] 3.1 ایجاد فایل `emailService.js`
    - فایل جدید `backend/src/services/emailService.js` ایجاد کنید
    - تابع `sendTaskAssignmentEmail(taskData)` را پیاده‌سازی کنید که از `renderEmailTemplate` و `sendEmail` در `utils/email.js` استفاده کند
    - اگر `assignee.email` وجود نداشت، بدون ارسال ایمیل برگردید
    - زبان ایمیل را از `assignee.language` بخوانید (پیش‌فرض `'en'`)
    - _Bug_Condition: `assigned_to IS NOT NULL AND assigned_to != created_by AND NOT fileExists('emailService.js')`_
    - _Expected_Behavior: ایمیل اعلان تخصیص ارسال می‌شود؛ در صورت شکست SMTP، فقط `emailError` در پاسخ قرار می‌گیرد_
    - _Preservation: وظایف بدون `assigned_to` هیچ تلاشی برای ایمیل نمی‌کنند (3.1, 3.2)_
    - _Requirements: 2.1, 2.2_

  - [ ] 3.2 رفع متغیر `sectionName` تعریف‌نشده در `membershipController.js`
    - در تابع `removeUserFromSection`، قبل از بلوک ایمیل، کوئری `SELECT name FROM sections WHERE id = $1` اضافه کنید
    - نتیجه را در متغیر `sectionName` ذخیره کنید: `sectionNameResult.rows[0]?.name || ''`
    - همین کوئری را در `updateSectionMembership` نیز اضافه کنید
    - _Bug_Condition: `(action == 'removeUserFromSection' OR action == 'updateSectionMembership') AND sectionName IS UNDEFINED`_
    - _Expected_Behavior: نام بخش از DB واکشی شده و در قالب ایمیل استفاده می‌شود (بدون ReferenceError)_
    - _Preservation: عملیات حذف/به‌روزرسانی عضویت DB، audit log و chat removal همچنان کار می‌کنند (3.3, 3.4)_
    - _Requirements: 2.3, 2.4_

  - [ ] 3.3 پیاده‌سازی تابع `reorderTasks`
    - Migration جدید بسازید: `backend/migrations/add_position_to_tasks.sql` با `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS position INTEGER DEFAULT 0`
    - در `taskController.js`، بدنه تابع `reorderTasks` را پیاده‌سازی کنید
    - از transaction استفاده کنید: `BEGIN` → `UPDATE tasks SET position = $1 WHERE id = $2 AND section_id = $3` برای هر taskId → `COMMIT`
    - در صورت خطا `ROLLBACK` کنید
    - بلوک `finally { await client.end() }` را حتماً اضافه کنید
    - کوئری `getTasksBySection` را برای `ORDER BY t.position ASC, t.created_at DESC` به‌روزرسانی کنید
    - _Bug_Condition: `taskIds IS NOT EMPTY AND reorderTasks_body_is_stub == true AND NO_UPDATE_QUERY_EXECUTED`_
    - _Expected_Behavior: موقعیت هر وظیفه در DB به‌روزرسانی می‌شود؛ واکشی بعدی ترتیب جدید را نشان می‌دهد_
    - _Preservation: آرایه خالی taskIds همچنان پاسخ 400 برمی‌گرداند (3.5)_
    - _Requirements: 2.5, 2.6_

  - [ ] 3.4 اضافه کردن `finally { await client.end() }` برای جلوگیری از نشت اتصال
    - در `getTasksBySection`، اتصال را به خارج از `try` منتقل کرده و `finally` اضافه کنید
    - الگوی صحیح: `try { await client.connect(); ... } catch { ... } finally { await client.end(); }`
    - همین اصلاح را برای `createTask`، `getTaskById`، `updateTask`، `assignTask` و `changeTaskStatus` اعمال کنید
    - _Bug_Condition: `dbQueryThrowsError == true AND finallyBlock IS MISSING AND client.end() IS NOT CALLED`_
    - _Expected_Behavior: در هر شرایطی — موفق یا خطا — اتصال در `finally` بسته می‌شود_
    - _Preservation: اتصالات موفق پاسخ صحیح برمی‌گردانند و اتصال بسته می‌شود (3.6)_
    - _Requirements: 2.7_

  - [ ] 3.5 تأیید: تست اکتشافی شرط باگ اکنون pass می‌شود
    - **Property 1: Expected Behavior** - باگ‌های بحرانی رفع شدند
    - **مهم**: همان تست‌های بخش ۱ را دوباره اجرا کنید — تست جدید ننویسید
    - تست‌ها رفتار مورد انتظار را encode کرده‌اند
    - وقتی این تست‌ها pass شوند، رفع باگ‌ها تأیید می‌شود
    - **نتیجه مورد انتظار**: همه تست‌های Property 1 اکنون PASS شوند
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [ ] 3.6 تأیید: تست‌های preservation همچنان pass می‌شوند
    - **Property 2: Preservation** - رفتارهای موجود تغییر نکرده
    - **مهم**: همان تست‌های بخش ۲ را دوباره اجرا کنید — تست جدید ننویسید
    - **نتیجه مورد انتظار**: همه تست‌های Preservation همچنان PASS شوند (بدون regression)
    - تأیید کنید هیچ رفتار موجودی شکسته نشده

---

## ۴. رفع باگ‌های امنیتی (اولویت ۲)

- [ ] 4. رفع باگ‌های امنیتی اولویت ۲

  - [ ] 4.1 اجباری کردن `JWT_SECRET`
    - در `backend/src/controllers/auth.js`، خط `const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey'` را حذف کنید
    - جایگزین کنید با: `if (!process.env.JWT_SECRET) { throw new Error('JWT_SECRET environment variable is required'); } const JWT_SECRET = process.env.JWT_SECRET;`
    - همین تغییر را در `backend/src/middlewares/authMiddleware.js` نیز اعمال کنید
    - _Bug_Condition: `process.env.JWT_SECRET IS UNDEFINED AND JWT_SECRET FALLS BACK TO 'supersecretkey'`_
    - _Expected_Behavior: هنگام راه‌اندازی بدون JWT_SECRET، سرور خطا می‌دهد و اجرا نمی‌شود_
    - _Preservation: اگر JWT_SECRET تنظیم شده باشد، توکن‌ها صادر و اعتبارسنجی می‌شوند (3.7)_
    - _Requirements: 2.8_

  - [ ] 4.2 محدود کردن CORS در Socket.IO
    - در `backend/server.js`، مقدار `origin: "*"` را حذف کنید
    - `allowedOrigins` و `localNetworkPatterns` را تعریف یا ایمپورت کنید (همان مقادیر `app.js`)
    - تابع `origin` را برای بررسی لیست مجاز و الگوهای شبکه محلی پیاده‌سازی کنید
    - _Bug_Condition: `socketIO_cors_origin == "*" AND express_cors_origin IS RESTRICTED`_
    - _Expected_Behavior: اتصال Socket.IO از دامنه‌های نامجاز رد می‌شود_
    - _Preservation: کلاینت‌های مجاز Socket.IO همچنان اتصال برقرار می‌کنند (3.8)_
    - _Requirements: 2.9_

  - [ ] 4.3 فعال‌سازی Rate Limiting روی اندپوینت‌های احراز هویت
    - در `backend/src/routes/auth.js`، `loginLimiter` را uncomment کرده و حد را به ۱۰ بار در ۱۵ دقیقه تنظیم کنید
    - `passwordResetLimiter` جدید بسازید: حداکثر ۵ بار در ۱ ساعت
    - هر دو middleware را به route‌های مربوطه اضافه کنید: `router.post('/login', loginLimiter, ...)` و `router.post('/request-password-reset', passwordResetLimiter, ...)`
    - _Bug_Condition: `requestCount FROM ip IN LAST_15_MIN > 10 AND rateLimiterMiddleware IS COMMENTED_OUT`_
    - _Expected_Behavior: بیش از ۱۰ درخواست login از یک IP → پاسخ `429`؛ بیش از ۵ درخواست reset → پاسخ `429`_
    - _Preservation: درخواست‌های ورود در محدوده مجاز پذیرفته می‌شوند (3.9)_
    - _Requirements: 2.10, 2.11_

  - [ ] 4.4 محافظت از نام کاربری رزرو شده `su-admin`
    - در `backend/src/controllers/userController.js`، آرایه `RESERVED_USERNAMES = ['su-admin']` تعریف کنید
    - در `createUser`، بعد از اعتبارسنجی اولیه، بررسی کنید: `if (RESERVED_USERNAMES.includes(username)) return res.status(400).json({ message: 'این نام کاربری رزرو شده است.' })`
    - همین بررسی را در `editUser` برای تغییر نام کاربری نیز اضافه کنید
    - _Bug_Condition: `(input.username == 'su-admin') AND guardCheck IS MISSING`_
    - _Expected_Behavior: ایجاد یا ویرایش کاربر با نام `su-admin` → پاسخ `400`_
    - _Preservation: کاربر جدید با نام کاربری معتبر و غیررزرو به‌درستی ایجاد می‌شود (3.10)_
    - _Requirements: 2.12, 2.13_

---

## ۵. رفع باگ‌های عملکردی (اولویت ۳)

- [ ] 5. رفع باگ‌های عملکردی اولویت ۳

  - [ ] 5.1 ایجاد `pg.Pool` مشترک
    - فایل جدید `backend/src/config/pool.js` بسازید
    - Pool با تنظیمات: `max: 20`، `idleTimeoutMillis: 30000`، `connectionTimeoutMillis: 2000`
    - متغیرهای اتصال را از `process.env` بخوانید (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`)
    - event handler برای `pool.on('error', ...)` اضافه کنید
    - در `taskController.js` و هندلرهای Socket.IO در `server.js`، `new Client()` را با `pool.query()` جایگزین کنید
    - سپس `membershipController.js`، `auth.js` و `chatController.js` را نیز به Pool منتقل کنید
    - _Bug_Condition: `usesNewClient == true AND sharedPoolModule IS NOT EXISTS`_
    - _Expected_Behavior: همه بخش‌های کد از Pool مشترک استفاده می‌کنند_
    - _Preservation: کوئری‌های Pool همان نتایج صحیح قبلی را برمی‌گردانند (3.11)_
    - _Requirements: 2.14_

  - [ ] 5.2 رفع کوئری N+1 در `getMyTasks`
    - در `taskController.js`، `Promise.all` با کوئری‌های جداگانه برای هر وظیفه را حذف کنید
    - کوئری واحد با `LEFT JOIN` بنویسید: جداول `tasks`، `sections`، `users` (برای سازنده) و `users` (برای مسئول) را join کنید
    - ستون‌های alias بسازید: `creator_id`، `creator_username`، `creator_email`، `assignee_id`، `assignee_username`، `assignee_email`
    - اطمینان حاصل کنید که Super Admin همه وظایف سیستم را می‌بیند (بدون فیلتر `WHERE`)
    - ساختار پاسخ باید همان فیلدهای `creator` و `assignee` قبلی را داشته باشد
    - _Bug_Condition: `tasks.length > 0 AND FOR EACH TASK: individualQueryForCreator AND individualQueryForAssignee`_
    - _Expected_Behavior: برای N وظیفه فقط ۱ کوئری DB اجرا می‌شود (نه N×2+1)_
    - _Preservation: فیلدهای `creator`، `assignee` و `section` در پاسخ حفظ می‌شوند؛ Super Admin همه وظایف را می‌بیند (3.12, 3.13)_
    - _Requirements: 2.15_

---

## ۶. رفع باگ‌های کیفیت کد (اولویت ۴)

- [ ] 6. رفع باگ‌های کیفیت کد اولویت ۴

  - [ ] 6.1 استانداردسازی فرمت پاسخ‌های API
    - در `membershipController.js`، همه `res.json({ message: '...' })` را به `res.json({ success: true, message: '...', data: ... })` تبدیل کنید
    - پاسخ‌های خطا را به `res.status(4xx).json({ success: false, message: '...' })` تبدیل کنید
    - در `taskController.js`، `deleteTask` و سایر اندپوینت‌های ناهماهنگ را اصلاح کنید
    - اطمینان حاصل کنید فیلد `message` در همه پاسخ‌ها وجود دارد
    - _Bug_Condition: `responseFormat NOT IN ['{ success, message, data?, error? }']`_
    - _Expected_Behavior: همه اندپوینت‌های اصلاح‌شده از فرمت `{ success, message, data?, error? }` پیروی می‌کنند_
    - _Preservation: فیلد `message` در پاسخ استاندارد جدید حفظ می‌شود (3.14)_
    - _Requirements: 2.16_

  - [ ] 6.2 حذف فایل‌های پشتیبان و لاگ از مخزن کد
    - فایل‌های زیر را حذف کنید:
      - `frontend/src/components/TaskDetails.jsx.backup`
      - `frontend/src/components/TaskList.jsx.backup`
      - `backend/package.json.backup`
    - `.gitignore` در ریشه پروژه را به‌روزرسانی کنید: الگوهای `*.backup`، `*.log`، `full-log.txt`، `server-debug.log` را اضافه کنید
    - بررسی کنید فایل‌های `backend/server.log`، `backend/server-debug.log` و `backend/full-log.txt` نیز در `.gitignore` پوشش داده شده باشند
    - _Bug_Condition: `EXISTS [*.backup, server.log, server-debug.log, full-log.txt] IN REPOSITORY`_
    - _Expected_Behavior: مخزن فاقد فایل‌های `.backup` و `.log` است؛ `.gitignore` این الگوها را پوشش می‌دهد_
    - _Requirements: 2.17_

  - [ ] 6.3 حذف ایمپورت‌های استفاده‌نشده از `app.js`
    - در `backend/src/app.js`، بلوک `const { requireFileAccess, logFileAccess, addFileSecurityHeaders, validateFileExists, rateLimitFileDownloads } = require('./middlewares/fileAccessMiddleware')` را حذف کنید
    - بررسی کنید که این توابع در هیچ route یا middleware‌ای استفاده نمی‌شوند
    - _Bug_Condition: `importedButUnused(['requireFileAccess', 'logFileAccess', ...]) == true`_
    - _Expected_Behavior: `app.js` ایمپورت‌های بی‌استفاده ندارد_
    - _Preservation: تمام route‌ها و middleware‌های فعال پس از حذف همچنان کار می‌کنند (3.15)_
    - _Requirements: 2.18_

---

## ۷. ایست بازرسی نهایی — اطمینان از pass بودن همه تست‌ها

- [ ] 7. ایست بازرسی نهایی — اطمینان از pass بودن همه تست‌ها
  - همه تست‌های property-based (بخش ۱ و ۲) را دوباره اجرا کنید
  - تأیید کنید:
    - [ ] **Property 1** (تست اکتشافی باگ‌های بحرانی): PASS
    - [ ] **Property 2** (تست‌های preservation): PASS
    - [ ] باگ ۱: ایجاد وظیفه با `assigned_to` → ایمیل ارسال یا `emailError` در پاسخ
    - [ ] باگ ۲: `removeUserFromSection` و `updateSectionMembership` → ایمیل با `sectionName` صحیح
    - [ ] باگ ۳: ارسال `taskIds` و GET بعدی → ترتیب جدید در DB ذخیره شده
    - [ ] باگ ۴: خطای DB در `getTasksBySection` → اتصال بسته می‌شود
    - [ ] باگ ۵: راه‌اندازی بدون `JWT_SECRET` → سرور خطا می‌دهد
    - [ ] باگ ۶: اتصال Socket.IO از دامنه نامجاز → رد می‌شود
    - [ ] باگ ۷: ۱۱ درخواست login متوالی از یک IP → پاسخ `429`
    - [ ] باگ ۸: ایجاد کاربر با `username = 'su-admin'` → پاسخ `400`
    - [ ] باگ ۹: Pool مشترک به‌جای `new Client()` جدید در همه کنترلرها
    - [ ] باگ ۱۰: `getMyTasks` با ۵۰ وظیفه → فقط ۱ کوئری DB؛ ساختار پاسخ حفظ شده
    - [ ] باگ ۱۱: پاسخ‌های اندپوینت‌های اصلاح‌شده → همه شامل `{ success, message }`
    - [ ] باگ ۱۲: مخزن فاقد `*.backup` و `.log` است
    - [ ] باگ ۱۳: `app.js` ایمپورت‌های بی‌استفاده ندارد
  - در صورت بروز مشکل یا ابهام، با کاربر مشورت کنید

## Task Dependency Graph

```json
{
  "waves": [
    {
      "wave": 1,
      "tasks": ["1", "2"],
      "description": "تست‌های اکتشافی و preservation — قبل از هر فیکسی"
    },
    {
      "wave": 2,
      "tasks": ["3.1", "3.2", "3.3", "3.4"],
      "description": "رفع باگ‌های بحرانی اولویت ۱"
    },
    {
      "wave": 3,
      "tasks": ["3.5", "3.6"],
      "description": "تأیید رفع باگ‌های بحرانی و بررسی preservation"
    },
    {
      "wave": 4,
      "tasks": ["4.1", "4.2", "4.3", "4.4"],
      "description": "رفع باگ‌های امنیتی اولویت ۲"
    },
    {
      "wave": 5,
      "tasks": ["5.1"],
      "description": "ایجاد pg.Pool مشترک"
    },
    {
      "wave": 6,
      "tasks": ["5.2", "6.1", "6.2", "6.3"],
      "description": "رفع N+1 (وابسته به Pool) و باگ‌های کیفیت کد"
    },
    {
      "wave": 7,
      "tasks": ["7"],
      "description": "ایست بازرسی نهایی"
    }
  ]
}
```

## Notes

- وظایف ۱ و ۲ (تست‌های اکتشافی و preservation) باید **قبل از هر فیکسی** نوشته و اجرا شوند
- وظیفه ۵.۲ به ۵.۱ وابسته است — ابتدا Pool مشترک ایجاد شود
- باگ‌های اولویت ۱ (بحرانی) به دلیل تأثیر مستقیم بر عملکرد اصلی در اولویت رفع قرار دارند
- باگ‌های اولویت ۲ (امنیتی) بلافاصله بعد از بحرانی‌ها رفع می‌شوند
- مهاجرت از `pg.Client` به `pg.Pool` (باگ ۹) ممکن است نیازمند refactoring گسترده باشد؛ با دقت اجرا شود
- تمام فایل‌های تغییریافته باید قبل از merge تست یکپارچگی (integration test) را پاس کنند
