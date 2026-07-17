# طراحی فنی رفع باگ‌های مدیریت وظایف

## Overview

این سند طراحی فنی برای رفع ۱۳ باگ شناسایی‌شده در اپلیکیشن مدیریت وظایف است.
باگ‌ها در چهار دسته اولویت‌بندی شده‌اند و رویکرد رفع هر کدام بر اساس متدولوژی
شرط باگ (Bug Condition) تعریف می‌شود:

- **C(X)**: شرط باگ — ورودی‌هایی که باگ را فعال می‌کنند
- **P(result)**: رفتار مورد انتظار پس از رفع باگ
- **¬C(X)**: ورودی‌هایی که نباید تحت تأثیر قرار بگیرند


## Glossary

- **Bug_Condition (C)**: شرطی که باگ را فعال می‌کند
- **Property (P)**: رفتار صحیح مورد انتظار پس از اعمال فیکس
- **Preservation (¬C)**: رفتارهای موجود که نباید تغییر کنند
- **pg.Client**: کلاس اتصال یک‌بار مصرف PostgreSQL (کتابخانه `pg`)
- **pg.Pool**: استخر اتصال‌های قابل استفاده مجدد PostgreSQL
- **emailService**: سرویس مرکزی ارسال ایمیل که باید در `backend/src/services/emailService.js` ایجاد شود
- **JWT_SECRET**: کلید امضای توکن JWT — باید از متغیر محیطی خوانده شود
- **reorderTasks**: تابع مرتب‌سازی وظایف در `taskController.js` که stub خالی دارد
- **sectionName**: متغیر نام بخش که در `membershipController.js` تعریف‌نشده استفاده می‌شود
- **su-admin**: نام کاربری رزرو‌شده برای Super Admin — نباید قابل ثبت باشد
- **N+1 Query**: مشکل اجرای N کوئری اضافه برای N رکورد به جای یک JOIN واحد


---

## Bug Details

---

### باگ ۱ — ماژول `emailService` وجود ندارد

#### شرط باگ

باگ زمانی بروز می‌کند که در `createTask` مقدار `assigned_to` تنظیم شده باشد و با شخص سازنده متفاوت باشد.
کنترلر تلاش می‌کند `require('../services/emailService')` را اجرا کند ولی فایل وجود ندارد.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست ایجاد وظیفه
  OUTPUT: boolean

  RETURN input.assigned_to IS NOT NULL
         AND input.assigned_to != input.created_by
         AND NOT fileExists('backend/src/services/emailService.js')
END FUNCTION
```

**مثال‌های بروز باگ:**
- ساخت وظیفه با `assigned_to = "user-uuid-123"` → خطای `MODULE_NOT_FOUND` در لاگ
- کاربر مسئول هیچ ایمیل اعلانی دریافت نمی‌کند
- تابع `createTask` پاسخ موفق برمی‌گرداند در حالی که ایمیل ارسال نشده

**ریشه‌ی احتمالی:** فایل `emailService.js` در دایرکتوری `services` ایجاد نشده است.
کنترلر `taskController.js` به سرویسی ارجاع می‌دهد که هرگز پیاده‌سازی نشده؛ در حالی که ابزارهای
`renderEmailTemplate` و `sendEmail` در `utils/email.js` موجود هستند.


---

### باگ ۲ — متغیر `sectionName` تعریف‌نشده

#### شرط باگ

باگ در دو تابع `removeUserFromSection` و `updateSectionMembership` در `membershipController.js`
رخ می‌دهد؛ جایی که متغیر `sectionName` هرگز مقداردهی نمی‌شود ولی در قالب ایمیل استفاده می‌شود.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست حذف یا به‌روزرسانی عضویت بخش
  OUTPUT: boolean

  RETURN (input.action == 'removeUserFromSection'
          OR input.action == 'updateSectionMembership')
         AND sectionName IS UNDEFINED IN SCOPE
         AND user.email IS NOT NULL
END FUNCTION
```

**مثال‌های بروز باگ:**
- حذف کاربر از بخش → `ReferenceError: sectionName is not defined` در لاگ
- تغییر سطح دسترسی به بخش → همان خطا هنگام تهیه محتوای ایمیل
- عملیات حذف/به‌روزرسانی با موفقیت انجام می‌شود ولی ایمیل ارسال نمی‌شود

**ریشه‌ی احتمالی:** کوئری واکشی نام بخش (`SELECT name FROM sections WHERE id = $1`)
قبل از بلوک ایمیل اجرا نمی‌شود. نام بخش در متغیر `sectionName` ذخیره نمی‌شود.


---

### باگ ۳ — تابع `reorderTasks` پیاده‌سازی نشده

#### شرط باگ

باگ زمانی رخ می‌دهد که کاربر ترتیب وظایف را تغییر دهد و درخواست
`PUT /api/sections/:sectionId/tasks/reorder` به بک‌اند ارسال شود.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست مرتب‌سازی مجدد وظایف
  OUTPUT: boolean

  RETURN input.taskIds IS NOT EMPTY ARRAY
         AND reorderTasks_body_is_stub == true
         AND NO UPDATE_QUERY_EXECUTED
END FUNCTION
```

**مثال‌های بروز باگ:**
- ارسال `{ taskIds: ["id1", "id2", "id3"] }` → پاسخ `200 OK` بدون هیچ تغییری در DB
- بارگذاری مجدد صفحه → ترتیب اصلی وظایف نمایش داده می‌شود
- ستون `position` در جدول `tasks` وجود ندارد

**ریشه‌ی احتمالی:**
1. ستون `position` در جدول `tasks` تعریف نشده
2. بدنه تابع `reorderTasks` در `taskController.js` خالی است — فقط اعتبارسنجی ورودی و پاسخ موفق


---

### باگ ۴ — نشت اتصال `pg.Client` در هنگام خطا

#### شرط باگ

باگ در `getTasksBySection` و چند تابع دیگر در `taskController.js` رخ می‌دهد.
هنگامی که یک کوئری با خطا مواجه شود، `client.end()` فراخوانی نمی‌شود.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست به اندپوینتی که pg.Client بدون finally block استفاده می‌کند
  OUTPUT: boolean

  RETURN dbQueryThrowsError == true
         AND finallyBlock IS MISSING
         AND client.end() IS NOT CALLED
END FUNCTION
```

**مثال‌های بروز باگ:**
- خطای DB در `getTasksBySection` → اتصال باز می‌ماند
- درخواست‌های همزمان با خطا → تجمع اتصالات باز
- پس از ۱۰۰ درخواست خطادار → PostgreSQL به سقف اتصال می‌رسد و سرویس از کار می‌افتد

**توابع آسیب‌دیده در `taskController.js`:**
- `getTasksBySection` — بزرگترین خطر (بدون `finally`)
- `createTask` — چندین `pg.Client` جدید ایجاد می‌کند؛ برخی بدون `finally`
- `getTaskById`، `updateTask`، `assignTask`، `changeTaskStatus` — هر کدام `pg.Client` جدید


---

### باگ ۵ — کلید JWT پیش‌فرض (Hardcoded Fallback)

#### شرط باگ

باگ زمانی فعال می‌شود که متغیر محیطی `JWT_SECRET` تنظیم نشده باشد.

```
FUNCTION isBugCondition(input)
  INPUT: وضعیت محیط اجرا
  OUTPUT: boolean

  RETURN process.env.JWT_SECRET IS UNDEFINED OR EMPTY
         AND JWT_SECRET FALLS BACK TO 'supersecretkey'
END FUNCTION
```

**محل‌های آلوده:**
- `backend/src/controllers/auth.js` — خط اول: `const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey'`
- `backend/src/middlewares/authMiddleware.js` — خط اول: همان الگو

**مثال‌های بروز باگ:**
- سرور بدون `.env` اجرا می‌شود → هر مهاجمی می‌تواند توکن با کلید `supersecretkey` جعل کند
- سرویس بدون هیچ خطا و هشداری راه‌اندازی می‌شود

---

### باگ ۶ — CORS باز در Socket.IO

#### شرط باگ

باگ زمانی رخ می‌دهد که یک اتصال Socket.IO از دامنه‌ای غیر از دامنه‌های مجاز Express برقرار شود.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست اتصال Socket.IO
  OUTPUT: boolean

  RETURN socketIO_cors_origin == "*"
         AND express_cors_origin IS RESTRICTED
END FUNCTION
```

**محل آلوده:** `backend/server.js` — خط ۱۴:
```javascript
const io = new Server(server, {
  cors: { origin: "*", ... }  // ← باید همان allowedOrigins باشد
});
```


---

### باگ ۷ — نبود Rate Limiting روی اندپوینت‌های احراز هویت

#### شرط باگ

باگ زمانی فعال می‌شود که تعداد درخواست‌های ورود یا بازیابی رمز از یک IP از حد مجاز تجاوز کند.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست HTTP به /api/auth/login یا /api/auth/request-password-reset
  OUTPUT: boolean

  RETURN requestCount FROM input.ip IN LAST_15_MIN > 10
         AND rateLimiterMiddleware IS COMMENTED_OUT
END FUNCTION
```

**وضعیت فعلی در `routes/auth.js`:**
- `loginLimiter` تعریف شده (حداکثر ۵ بار در ۱۵ دقیقه) ولی در یک خط comment شده
- `requestPasswordReset` هیچ محدودیتی ندارد
- `express-rate-limit` نصب است ولی استفاده نمی‌شود

---

### باگ ۸ — امکان ثبت کاربر با نام کاربری `su-admin`

#### شرط باگ

باگ زمانی رخ می‌دهد که درخواست ساخت کاربر با `username = 'su-admin'` ارسال شود.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست createUser یا editUser
  OUTPUT: boolean

  RETURN (input.username == 'su-admin'
          OR input.newUsername == 'su-admin')
         AND guardCheck IS MISSING
END FUNCTION
```

**محل آلوده:** `backend/src/controllers/userController.js`
- `createUser`: هیچ چک رزرو‌بودن نام کاربری وجود ندارد
- `editUser`: اگر کاربر دیگری بخواهد نامش را به `su-admin` تغییر دهد، مسدود نمی‌شود


---

### باگ ۹ — ساخت `pg.Client` جدید به ازای هر درخواست

#### شرط باگ

باگ زمانی رخ می‌دهد که هر درخواست HTTP یا پیام Socket.IO سعی می‌کند یک اتصال جدید ایجاد کند.

```
FUNCTION isBugCondition(input)
  INPUT: هر درخواست HTTP یا رویداد Socket.IO
  OUTPUT: boolean

  RETURN usesNewClient == true
         AND sharedPoolModule IS NOT EXISTS
END FUNCTION
```

**گستره آلودگی:**
- تمام توابع در `taskController.js` (۷+ مورد)
- تمام توابع در `membershipController.js` (۶+ مورد)
- هندلرهای Socket.IO در `server.js` — هر اتصال و هر پیام یک `new Client()` می‌سازد
- `auth.js` (login, refresh, logout, reset)
- `chatController.js`، `sectionController.js`

---

### باگ ۱۰ — کوئری N+1 در `getMyTasks`

#### شرط باگ

باگ زمانی رخ می‌دهد که `getMyTasks` برای کاربری با N وظیفه فراخوانی شود.

```
FUNCTION isBugCondition(input)
  INPUT: درخواست getMyTasks برای کاربر با N وظیفه
  OUTPUT: boolean

  RETURN tasks.length > 0
         AND FOR EACH TASK:
               individualQueryForCreator == true
               AND individualQueryForAssignee == true
         AND NO_JOIN_QUERY_USED
END FUNCTION
```

**کد آلوده در `taskController.js`:**
```javascript
// N×2 کوئری برای N وظیفه
const tasksWithUsers = await Promise.all(tasks.map(async (task) => {
  if (taskData.created_by) {
    await client.query('SELECT ... FROM users WHERE id = $1', [taskData.created_by]);
  }
  if (taskData.assigned_to) {
    await client.query('SELECT ... FROM users WHERE id = $1', [taskData.assigned_to]);
  }
}));
```


---

### باگ ۱۱ — فرمت ناهماهنگ پاسخ‌های API

#### شرط باگ

باگ زمانی رخ می‌دهد که کلاینت پاسخ اندپوینت‌های مختلف را پردازش کند.

```
FUNCTION isBugCondition(input)
  INPUT: پاسخ هر اندپوینت API
  OUTPUT: boolean

  RETURN responseFormat NOT IN [
    '{ success, message, data?, error? }'
  ]
END FUNCTION
```

**نمونه‌های ناهماهنگی موجود:**
- `membershipController.js` → `{ message: '...' }` بدون فیلد `success`
- `taskController.js` (deleteTask) → `{ message: 'وظیفه پیدا نشد.' }` بدون `success: false`
- `userController.js` → `{ message: '...' }` در همه جا
- `taskController.js` (createTask) → `{ success: true, message, data, emailSent, emailError }` — اضافه‌کار

---

### باگ ۱۲ — فایل‌های پشتیبان و لاگ در کد منبع

#### شرط باگ

```
FUNCTION isBugCondition(input)
  INPUT: محتویات مخزن کد
  OUTPUT: boolean

  RETURN EXISTS [
    'frontend/src/components/TaskDetails.jsx.backup',
    'frontend/src/components/TaskList.jsx.backup',
    'backend/package.json.backup',
    'backend/server.log',
    'backend/server-debug.log',
    'backend/full-log.txt'
  ] IN REPOSITORY
  OR NOT EXISTS '.gitignore' CONTAINING '*.backup'
END FUNCTION
```

**فایل‌های تأیید‌شده که باید حذف شوند:**
- `frontend/src/components/TaskDetails.jsx.backup`
- `frontend/src/components/TaskList.jsx.backup`
- `backend/package.json.backup`

**فایل‌های لاگ که باید به `.gitignore` اضافه شوند:**
- `*.backup`، `*.log`، `full-log.txt`، `server-debug.log`


---

### باگ ۱۳ — ایمپورت‌های استفاده‌نشده در `app.js`

#### شرط باگ

```
FUNCTION isBugCondition(input)
  INPUT: فایل backend/src/app.js
  OUTPUT: boolean

  RETURN importedButUnused([
    'requireFileAccess',
    'logFileAccess',
    'addFileSecurityHeaders',
    'validateFileExists',
    'rateLimitFileDownloads'
  ]) == true
END FUNCTION
```

**وضعیت فعلی:** تمام ۵ تابع از `middlewares/fileAccessMiddleware` ایمپورت می‌شوند
ولی در هیچ route یا middleware‌ای استفاده نمی‌شوند.

---

## Expected Behavior

### الزامات حفظ رفتار (Preservation Requirements)

**رفتارهایی که نباید تغییر کنند:**

- وظایف بدون `assigned_to` نباید هیچ تلاشی برای ارسال ایمیل داشته باشند (3.1)
- وظیفه‌ای که به سازنده‌اش تخصیص می‌یابد ایمیل نمی‌گیرد (3.2)
- عملیات حذف و به‌روزرسانی عضویت بخش — DB، audit log، و chat removal کماکان کار می‌کنند (3.3، 3.4)
- آرایه خالی `taskIds` همچنان خطای `400` برمی‌گرداند (3.5)
- اتصالات موفق پایگاه داده پاسخ صحیح برمی‌گردانند (3.6)
- اگر `JWT_SECRET` به درستی تنظیم شده باشد توکن‌ها صادر و اعتبارسنجی می‌شوند (3.7)
- کلاینت‌های مجاز Socket.IO کماکان اتصال برقرار می‌کنند (3.8)
- درخواست‌های ورود در محدوده مجاز پذیرفته می‌شوند (3.9)
- کاربر جدید با نام کاربری معتبر ایجاد می‌شود (3.10)
- Pool صحیح نتایج برمی‌گرداند (3.11)
- `getMyTasks` با JOIN همان فیلدهای `creator` و `assignee` را برمی‌گرداند (3.12)
- Super Admin همه وظایف سیستم را می‌بیند (3.13)
- فیلد `message` در پاسخ استاندارد جدید حفظ می‌شود (3.14)
- تمام route‌ها و middleware‌های فعال پس از رفع باگ ۱۳ کار می‌کنند (3.15)


---

## Hypothesized Root Cause

### باگ ۱ — Missing emailService
کنترلر `taskController.js` از یک سرویس انتزاعی استفاده می‌کند که هرگز ساخته نشده.
توابع `renderEmailTemplate` و `sendEmail` در `utils/email.js` وجود دارند ولی wrapper سرویسی ندارند.

### باگ ۲ — Undefined sectionName
در `removeUserFromSection` و `updateSectionMembership`، کوئری واکشی نام بخش فراموش شده.
متغیر `sectionName` بدون مقداردهی در قالب ایمیل استفاده شده.

### باگ ۳ — reorderTasks Stub
فراموش شده که ستون `position` به جدول `tasks` اضافه شود و منطق UPDATE پیاده‌سازی شود.
تابع فقط validation دارد و بدون عملیات DB پاسخ موفق برمی‌گرداند.

### باگ ۴ — Connection Leak
در `getTasksBySection`، اتصال مستقیم داخل `try` ساخته می‌شود ولی بلوک `finally` ندارد.
سایر توابع `taskController.js` هم الگوی مشابهی دارند.

### باگ ۵ — JWT Fallback
توسعه‌دهنده برای سهولت توسعه محلی fallback گذاشته ولی در محیط production فراموش شده حذف شود.

### باگ ۶ — Socket.IO CORS
تنظیم Socket.IO جدا از تنظیم CORS اکسپرس در `app.js` انجام شده و هماهنگ‌سازی فراموش شده.

### باگ ۷ — No Rate Limiting
`loginLimiter` تعریف شده ولی در خط فعال comment شده (احتمالاً برای debugging).
اندپوینت password reset اصلاً limiter ندارد.

### باگ ۸ — su-admin Guard Missing
اعتبارسنجی نام کاربری رزرو شده در `createUser` و `editUser` اضافه نشده.

### باگ ۹ — No Connection Pooling
معماری اولیه از `pg.Client` مستقیم استفاده کرده. `db.js` فقط Sequelize export می‌کند
و هیچ `pg.Pool` مشترکی تعریف نشده.

### باگ ۱۰ — N+1 Query
بعد از واکشی وظایف با Sequelize، به جای JOIN کردن جداول با یک کوئری واحد،
یک Promise.all با کوئری‌های جداگانه برای هر وظیفه استفاده شده.

### باگ ۱۱ — Inconsistent Response Format
هر کنترلر مستقل نوشته شده و استاندارد مشترکی تعریف نشده.

### باگ ۱۲ — Backup Files in Repo
فایل‌های موقت توسعه به `.gitignore` اضافه نشده‌اند.

### باگ ۱۳ — Unused Imports
ایمپورت‌ها از یک refactoring قدیمی باقی مانده‌اند.


---

## Correctness Properties

Property 1: Bug Condition — ارسال ایمیل تخصیص وظیفه

_For any_ درخواست ایجاد وظیفه که `assigned_to` مقدار دارد و با `created_by` متفاوت است،
تابع `createTask` پس از فیکس SHALL ایمیل اعلان تخصیص را با استفاده از `emailService`
(که خود از `renderEmailTemplate` و `sendEmail` استفاده می‌کند) ارسال کند و در صورت شکست
ایمیل، فقط فیلد `emailError` را در پاسخ موفق قرار دهد.

**Validates: Requirements 2.1, 2.2**

---

Property 2: Preservation — عملیات وظیفه بدون `assigned_to`

_For any_ درخواست ایجاد وظیفه که `assigned_to` ندارد یا با `created_by` برابر است،
تابع `createTask` پس از فیکس SHALL هیچ تلاشی برای ارسال ایمیل نکند و رفتار دقیقاً
مانند کد اصلی باشد.

**Validates: Requirements 3.1, 3.2**

---

Property 3: Bug Condition — نام بخش در ایمیل‌های عضویت

_For any_ فراخوانی `removeUserFromSection` یا `updateSectionMembership` که کاربر دارای ایمیل باشد،
تابع پس از فیکس SHALL نام بخش را از پایگاه داده واکشی کرده و در قالب ایمیل استفاده کند
(خطای `ReferenceError` نباشد).

**Validates: Requirements 2.3, 2.4**

---

Property 4: Preservation — عملیات اصلی حذف/به‌روزرسانی عضویت

_For any_ فراخوانی `removeUserFromSection` یا `updateSectionMembership`،
عملیات DB (حذف/به‌روزرسانی عضویت)، audit log، و chat membership پس از فیکس
SHALL دقیقاً مانند قبل اجرا شوند.

**Validates: Requirements 3.3, 3.4**

---

Property 5: Bug Condition — ذخیره ترتیب وظایف

_For any_ آرایه غیرخالی از `taskIds`، تابع `reorderTasks` پس از فیکس SHALL
موقعیت هر وظیفه را در پایگاه داده به‌روزرسانی کند به طوری که واکشی بعدی وظایف
ترتیب جدید را نشان دهد.

**Validates: Requirements 2.5, 2.6**

---

Property 6: Preservation — اعتبارسنجی ورودی reorderTasks

_For any_ آرایه خالی یا ورودی نامعتبر برای `reorderTasks`،
تابع پس از فیکس SHALL همان پاسخ `400` را برگرداند.

**Validates: Requirements 3.5**

---

Property 7: Bug Condition — بستن اتصال در هنگام خطا

_For any_ درخواست که طی پردازشش خطای DB رخ دهد،
هر تابع کنترلر پس از فیکس SHALL اتصال `pg.Client` را در بلوک `finally` ببندد.

**Validates: Requirements 2.7**

---

Property 8: Preservation — بستن اتصال در مسیر موفق

_For any_ درخواست که با موفقیت پردازش شود،
توابع کنترلر پس از فیکس SHALL اتصال را پس از اتمام کار ببندند (رفتار موجود حفظ شود).

**Validates: Requirements 3.6**

---

Property 9: Bug Condition — خطا در غیاب JWT_SECRET

_For any_ راه‌اندازی سرور که `JWT_SECRET` در محیط تعریف نشده باشد،
ماژول‌های `authMiddleware.js` و `auth.js` پس از فیکس SHALL در هنگام بارگذاری
خطا throw کنند و از اجرای سرور جلوگیری کنند.

**Validates: Requirements 2.8**

---

Property 10: Preservation — عملکرد JWT_SECRET معتبر

_For any_ راه‌اندازی سرور که `JWT_SECRET` تنظیم شده باشد،
سیستم پس از فیکس SHALL توکن‌ها را صادر و اعتبارسنجی کند مانند قبل.

**Validates: Requirements 3.7**

---

Property 11: Bug Condition — CORS محدود برای Socket.IO

_For any_ درخواست اتصال Socket.IO از دامنه‌ای که در `allowedOrigins` یا `localNetworkPatterns`
نیست، سرور پس از فیکس SHALL اتصال را رد کند.

**Validates: Requirements 2.9**

---

Property 12: Preservation — اتصال کلاینت‌های مجاز Socket.IO

_For any_ درخواست اتصال Socket.IO از دامنه‌ای که در لیست مجاز است،
سرور پس از فیکس SHALL اتصال را برقرار کند مانند قبل.

**Validates: Requirements 3.8**


Property 13: Bug Condition — Rate Limiting روی login

_For any_ IP که در ۱۵ دقیقه بیش از ۱۰ بار به `POST /api/auth/login` درخواست ارسال کند،
سیستم پس از فیکس SHALL پاسخ `429 Too Many Requests` برگرداند.

**Validates: Requirements 2.10**

---

Property 14: Bug Condition — Rate Limiting روی password reset

_For any_ IP که در یک ساعت بیش از ۵ بار به `POST /api/auth/request-password-reset`
درخواست ارسال کند، سیستم پس از فیکس SHALL پاسخ `429` برگرداند.

**Validates: Requirements 2.11**

---

Property 15: Preservation — درخواست‌های ورود در محدوده مجاز

_For any_ IP که تعداد درخواست‌هایش در محدوده مجاز باشد،
سیستم پس از فیکس SHALL درخواست را بپذیرد و پاسخ صحیح برگرداند.

**Validates: Requirements 3.9**

---

Property 16: Bug Condition — جلوگیری از ثبت نام با `su-admin`

_For any_ درخواست `createUser` یا `editUser` که `username = 'su-admin'` باشد،
سیستم پس از فیکس SHALL پاسخ `400` با پیام مناسب برگرداند.

**Validates: Requirements 2.12, 2.13**

---

Property 17: Preservation — ایجاد کاربر با نام معتبر

_For any_ درخواست ایجاد کاربر با نام کاربری معتبر و غیررزرو،
سیستم پس از فیکس SHALL کاربر را ایجاد کند مانند قبل.

**Validates: Requirements 3.10**

---

Property 18: Bug Condition — استفاده از Pool مشترک

_For any_ درخواست HTTP یا رویداد Socket.IO،
سیستم پس از فیکس SHALL از Pool مشترک در `backend/src/config/pool.js`
به جای `new Client()` جدید استفاده کند.

**Validates: Requirements 2.14**

---

Property 19: Preservation — صحت نتایج کوئری با Pool

_For any_ کوئری پایگاه داده که از Pool اجرا شود،
سیستم پس از فیکس SHALL همان نتایج صحیح قبلی را برگرداند.

**Validates: Requirements 3.11**

---

Property 20: Bug Condition — یک کوئری واحد در getMyTasks

_For any_ فراخوانی `getMyTasks` برای کاربری با N وظیفه،
تابع پس از فیکس SHALL تعداد کوئری‌ها را از N×2+1 به ۱ کاهش دهد
با استفاده از LEFT JOIN.

**Validates: Requirements 2.15**

---

Property 21: Preservation — ساختار پاسخ getMyTasks

_For any_ فراخوانی `getMyTasks`،
پاسخ پس از فیکس SHALL همان فیلدهای `creator` و `assignee` را داشته باشد
و Super Admin همه وظایف را ببیند.

**Validates: Requirements 3.12, 3.13**

---

Property 22: Bug Condition — فرمت استاندارد پاسخ API

_For any_ پاسخ اندپوینت‌های اصلی `taskController` و `membershipController`،
پاسخ پس از فیکس SHALL از فرمت `{ success, message, data?, error? }` پیروی کند.

**Validates: Requirements 2.16**

---

Property 23: Preservation — فیلد `message` در پاسخ

_For any_ کلاینت که فیلد `message` را از پاسخ می‌خواند،
پاسخ پس از فیکس SHALL فیلد `message` را حفظ کند.

**Validates: Requirements 3.14**

---

Property 24: Bug Condition — حذف فایل‌های پشتیبان

_For any_ بررسی مخزن کد،
مخزن پس از فیکس SHALL فاقد فایل‌های `.backup`، `server.log`، `server-debug.log`
و `full-log.txt` باشد و `.gitignore` این الگوها را شامل شود.

**Validates: Requirements 2.17**

---

Property 25: Bug Condition — حذف ایمپورت‌های استفاده‌نشده

_For any_ بارگذاری `app.js`،
سیستم پس از فیکس SHALL توابع `requireFileAccess`، `logFileAccess`،
`addFileSecurityHeaders`، `validateFileExists` و `rateLimitFileDownloads` را ایمپورت نکند.

**Validates: Requirements 2.18**

---

Property 26: Preservation — عملکرد route‌های app.js

_For any_ درخواست HTTP به route‌های فعال،
سیستم پس از فیکس SHALL همه route‌ها و middleware‌های فعال را به درستی راه‌اندازی کند.

**Validates: Requirements 3.15**


---

## Fix Implementation

---

### فیکس باگ ۱ — ایجاد `emailService.js`

**فایل جدید:** `backend/src/services/emailService.js`

```javascript
const { renderEmailTemplate, sendEmail } = require('../utils/email');

async function sendTaskAssignmentEmail(taskData) {
  const { assignee, title, section, due_date } = taskData;
  if (!assignee || !assignee.email) return;
  const language = assignee.language || 'en';
  const html = await renderEmailTemplate('taskAssigned', language, {
    username: assignee.username || assignee.email,
    taskTitle: title,
    sectionName: section?.name || '',
    dueDate: due_date || ''
  });
  await sendEmail({
    to: assignee.email,
    subject: language === 'fa' ? 'وظیفه جدید به شما محول شد' : 'New Task Assigned',
    html,
    text: `You have been assigned a new task: ${title}`
  });
}

module.exports = { sendTaskAssignmentEmail };
```

**تغییر در `taskController.js` (createTask):** کد موجود که `require('../services/emailService')`
می‌کند درست است — فقط فایل باید ایجاد شود.


---

### فیکس باگ ۲ — تعریف `sectionName` از پایگاه داده

**فایل:** `backend/src/controllers/membershipController.js`

**در `removeUserFromSection` — قبل از بلوک ایمیل اضافه شود:**
```javascript
// واکشی نام بخش برای استفاده در ایمیل
const sectionNameResult = await client.query(
  'SELECT name FROM sections WHERE id = $1',
  [sectionId]
);
const sectionName = sectionNameResult.rows[0]?.name || '';
```

**در `updateSectionMembership` — همان کوئری قبل از بلوک ایمیل اضافه شود.**

---

### فیکس باگ ۳ — پیاده‌سازی `reorderTasks`

**Migration جدید:** `backend/migrations/add_position_to_tasks.sql`
```sql
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS position INTEGER DEFAULT 0;
UPDATE tasks SET position = 0 WHERE position IS NULL;
```

**فایل:** `backend/src/controllers/taskController.js` — تابع `reorderTasks`

```javascript
exports.reorderTasks = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { taskIds } = req.body;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ success: false, message: 'taskIds must be a non-empty array' });
    }

    const client = new Client({ /* pg config */ });
    await client.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < taskIds.length; i++) {
        await client.query(
          'UPDATE tasks SET position = $1, updated_at = NOW() WHERE id = $2 AND section_id = $3',
          [i, taskIds[i], sectionId]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      await client.end();
    }

    res.json({ success: true, message: 'Tasks reordered successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reorder tasks', error: error.message });
  }
};
```

همچنین کوئری مرتب‌سازی در `getTasksBySection` باید `ORDER BY t.position ASC, t.created_at DESC` شود.


---

### فیکس باگ ۴ — اضافه کردن `finally { await client.end() }`

**فایل:** `backend/src/controllers/taskController.js`

تابع `getTasksBySection` باید از الگوی زیر پیروی کند:
```javascript
const client = new Client({ ... });
await client.connect();
try {
  // ... کوئری‌ها
  await client.end();
} catch (err) {
  res.status(500).json({ ... });
} finally {
  // حذف await client.end() از try و جا‌به‌جا کردن به finally:
  // await client.end();  ← اینجا قرار می‌گیرد اگر هنوز نبسته
}
```

**الگوی صحیح برای همه توابع:**
```javascript
try {
  await client.connect();
  // ... عملیات DB
} catch (err) {
  // handle error
} finally {
  await client.end();
}
```

توابع نیازمند اصلاح: `getTasksBySection`، `createTask` (تمام pg.Client‌ها)،
`getTaskById`، `updateTask`، `assignTask`، `changeTaskStatus`.

---

### فیکس باگ ۵ — JWT_SECRET اجباری

**فایل:** `backend/src/controllers/auth.js`

```javascript
// جایگزین کردن:
// const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey';
// با:
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}
const JWT_SECRET = process.env.JWT_SECRET;
```

همین تغییر در `backend/src/middlewares/authMiddleware.js` نیز اعمال شود.

---

### فیکس باگ ۶ — CORS محدود برای Socket.IO

**فایل:** `backend/server.js`

```javascript
// ایمپورت allowedOrigins و localNetworkPatterns از app.js یا تعریف مجدد:
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:8080',
  process.env.FRONTEND_URL,
].filter(Boolean);

const localNetworkPatterns = [
  /^http:\/\/192\.168\.\d+\.\d+:\d+$/,
  /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  /^http:\/\/localhost:\d+$/
];

const io = new Server(server, {
  cors: {
    origin: function(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      for (const pattern of localNetworkPatterns) {
        if (pattern.test(origin)) return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    },
    methods: ["GET", "POST"],
    credentials: true
  },
  allowEIO3: true,
  transports: ['websocket', 'polling']
});
```


---

### فیکس باگ ۷ — فعال‌سازی Rate Limiting

**فایل:** `backend/src/routes/auth.js`

```javascript
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقیقه
  max: 10, // حداکثر ۱۰ بار
  message: { message: 'Too many login attempts. Try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // ۱ ساعت
  max: 5, // حداکثر ۵ بار
  message: { message: 'Too many password reset requests. Try again after 1 hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// فعال‌سازی limiterها (uncomment و اضافه کردن passwordResetLimiter):
router.post('/login', loginLimiter, authController.login);
router.post('/request-password-reset', passwordResetLimiter, authController.requestPasswordReset);
```

---

### فیکس باگ ۸ — محافظت از نام کاربری `su-admin`

**فایل:** `backend/src/controllers/userController.js`

در `createUser` بعد از اعتبارسنجی اولیه:
```javascript
const RESERVED_USERNAMES = ['su-admin'];
if (RESERVED_USERNAMES.includes(username)) {
  return res.status(400).json({ message: 'این نام کاربری رزرو شده است.' });
}
```

در `editUser` بعد از یافتن کاربر و قبل از ذخیره:
```javascript
if (username && RESERVED_USERNAMES.includes(username)) {
  return res.status(400).json({ message: 'این نام کاربری رزرو شده است.' });
}
```

---

### فیکس باگ ۹ — Pool مشترک

**فایل جدید:** `backend/src/config/pool.js`

```javascript
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  max: 20,         // حداکثر اتصال همزمان
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('[Pool] Unexpected error on idle client:', err);
});

module.exports = pool;
```

**مسیر migration:** ابتدا `taskController.js` و هندلرهای Socket.IO در `server.js`
(داغ‌ترین مسیرها)، سپس `membershipController.js`، `auth.js`، `chatController.js`.

با Pool، به جای `client.connect()` و `client.end()`، از `pool.query()` مستقیم استفاده می‌شود.


---

### فیکس باگ ۱۰ — رفع N+1 در `getMyTasks`

**فایل:** `backend/src/controllers/taskController.js`

جایگزینی Promise.all با کوئری واحد:
```javascript
// به جای واکشی وظایف با Sequelize و سپس کوئری جداگانه برای هر user:
const tasksQuery = `
  SELECT
    t.*,
    s.id   AS section_id_val,
    s.name AS section_name,
    c.id         AS creator_id,
    c.username   AS creator_username,
    c.email      AS creator_email,
    a.id         AS assignee_id,
    a.username   AS assignee_username,
    a.email      AS assignee_email
  FROM tasks t
  LEFT JOIN sections s ON t.section_id = s.id
  LEFT JOIN users c    ON t.created_by = c.id
  LEFT JOIN users a    ON t.assigned_to = a.id
  ${isSuperAdmin ? '' : 'WHERE t.assigned_to = $1'}
  ORDER BY t.created_at DESC
`;
const params = isSuperAdmin ? [] : [userId];
const result = await pool.query(tasksQuery, params);

// ساختار پاسخ همان می‌ماند — فیلدهای creator و assignee از ستون‌های alias تشکیل می‌شوند
```

---

### فیکس باگ ۱۱ — فرمت استاندارد پاسخ

**اندپوینت‌های مشمول اصلاح:**

1. **`membershipController.js`** — `assignUserToProject`، `removeUserFromProject`،
   `listProjectMembers`، `assignUserToSection`، `removeUserFromSection`،
   `updateSectionMembership`، `listSectionMembers`:
   ```javascript
   // قبل: res.json({ message: '...' })
   // بعد: res.json({ success: true, message: '...', data: ... })
   // خطا: res.status(4xx).json({ success: false, message: '...' })
   ```

2. **`taskController.js`** — `deleteTask`، `getTaskStats` (فرمت‌بندی یکنواخت):
   فیلدهای اضافه مثل `emailSent` برای پیاده‌سازی داخلی حفظ می‌شوند ولی
   همیشه `success` و `message` وجود دارند.

---

### فیکس باگ ۱۲ — حذف فایل‌ها و به‌روزرسانی `.gitignore`

**حذف:**
- `frontend/src/components/TaskDetails.jsx.backup`
- `frontend/src/components/TaskList.jsx.backup`
- `backend/package.json.backup`

**فایل جدید/به‌روزرسانی:** `.gitignore` در ریشه پروژه:
```
# Backup files
*.backup

# Log files
*.log
full-log.txt
server-debug.log
backend.log
frontend.log
ngrep.log
```

---

### فیکس باگ ۱۳ — حذف ایمپورت‌های استفاده‌نشده

**فایل:** `backend/src/app.js`

خط زیر را حذف کنید:
```javascript
// حذف این خط:
const {
  requireFileAccess,
  logFileAccess,
  addFileSecurityHeaders,
  validateFileExists,
  rateLimitFileDownloads
} = require('./middlewares/fileAccessMiddleware');
```

اگر `fileAccessMiddleware` کاملاً استفاده نمی‌شود، کل import حذف می‌شود.


---

## Testing Strategy

### رویکرد اعتبارسنجی

استراتژی آزمایش در دو مرحله انجام می‌شود:

1. **مرحله اکتشاف (Exploratory):** اجرای تست روی کد اصلاح‌نشده برای تأیید بروز باگ
2. **مرحله تأیید (Fix + Preservation):** پس از اعمال فیکس، اطمینان از رفع باگ و عدم تغییر رفتارهای موجود

---

### Exploratory Bug Condition Checking

**هدف:** نشان دادن باگ روی کد اصلاح‌نشده — تأیید یا رد فرضیه ریشه‌ی علت.

**برنامه تست:**

**باگ ۱ — emailService:**
1. **تست ایجاد وظیفه با assigned_to:** درخواست `POST /api/sections/:id/tasks` با `assigned_to` معتبر
   → انتظار: خطای `MODULE_NOT_FOUND` در لاگ، ایمیل ارسال نمی‌شود (روی کد اصلاح‌نشده شکست می‌خورد)

**باگ ۲ — sectionName:**
2. **تست حذف کاربر از بخش:** فراخوانی `removeUserFromSection` با کاربری که ایمیل دارد
   → انتظار: `ReferenceError` در لاگ (روی کد اصلاح‌نشده شکست می‌خورد)

**باگ ۳ — reorderTasks:**
3. **تست reorder و بارگذاری مجدد:** ارسال آرایه taskIds، سپس GET section tasks
   → انتظار: ترتیب تغییر نمی‌کند (روی کد اصلاح‌نشده شکست می‌خورد)

**باگ ۴ — Connection Leak:**
4. **تست خطای DB در getTasksBySection:** مثلاً با sectionId نامعتبر
   → انتظار: اتصال باز می‌ماند (با monitoring قابل تأیید)

**باگ ۵ — JWT:**
5. **تست راه‌اندازی بدون JWT_SECRET:** حذف موقت از `.env`، راه‌اندازی سرور
   → انتظار: سرور بدون خطا راه‌اندازی می‌شود (مشکل!)

**باگ ۷ — Rate Limiting:**
6. **ارسال ۱۵ درخواست login متوالی:**
   → انتظار: همه پذیرفته می‌شوند (مشکل!)

**باگ ۸ — su-admin:**
7. **تست ایجاد کاربر با username = 'su-admin':**
   → انتظار: خطای conflict (اگر su-admin موجود باشد) یا موفق (اگر موجود نباشد — مشکل!)

**باگ ۱۰ — N+1:**
8. **لاگ کوئری‌های DB هنگام getMyTasks با ۵۰ وظیفه:**
   → انتظار: ۱۰۱ کوئری (۱ + ۵۰×۲)


---

### Fix Checking

**هدف:** تأیید اینکه برای همه ورودی‌های شرط باگ، رفتار صحیح حاصل می‌شود.

```
FOR ALL input WHERE isBugCondition(input) DO
  result := fixedFunction(input)
  ASSERT expectedBehavior(result)
END FOR
```

**چک‌لیست Fix Checking:**

- [ ] ایجاد وظیفه با `assigned_to` → ایمیل ارسال می‌شود (یا `emailError` در پاسخ)
- [ ] `removeUserFromSection` → ایمیل با `sectionName` صحیح ارسال می‌شود
- [ ] `updateSectionMembership` → ایمیل با `sectionName` صحیح ارسال می‌شود
- [ ] ارسال taskIds و GET بعدی → ترتیب جدید در DB ذخیره شده
- [ ] خطای DB در `getTasksBySection` → اتصال بسته می‌شود
- [ ] راه‌اندازی بدون `JWT_SECRET` → سرور خطا می‌دهد
- [ ] اتصال Socket.IO از دامنه نامجاز → رد می‌شود
- [ ] ۱۱ درخواست login متوالی از یک IP → پاسخ `429`
- [ ] ۶ درخواست password-reset از یک IP → پاسخ `429`
- [ ] ایجاد کاربر با `username = 'su-admin'` → پاسخ `400`
- [ ] GET `getMyTasks` با ۵۰ وظیفه → فقط ۱ کوئری DB
- [ ] پاسخ‌های اندپوینت‌های اصلاح‌شده → همه شامل `success` و `message`
- [ ] مخزن بعد از حذف → فاقد `*.backup` و `*.log`
- [ ] `app.js` → `fileAccessMiddleware` ایمپورت نمی‌شود

---

### Preservation Checking

**هدف:** تأیید اینکه برای ورودی‌هایی که شرط باگ ندارند، رفتار تغییر نکرده.

```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalFunction(input) = fixedFunction(input)
END FOR
```

**چک‌لیست Preservation Checking:**

- [ ] وظیفه بدون `assigned_to` → بدون تلاش برای ایمیل
- [ ] حذف کاربر از بخش → عملیات DB، audit log، chat removal همچنان کار می‌کنند
- [ ] `taskIds` خالی → پاسخ `400` همچنان برگردانده می‌شود
- [ ] `JWT_SECRET` تنظیم شده → توکن‌ها صادر و اعتبارسنجی می‌شوند
- [ ] کلاینت Socket.IO از دامنه مجاز → اتصال برقرار می‌شود
- [ ] درخواست‌های login در محدوده مجاز → پاسخ صحیح
- [ ] کاربر با نام معتبر → ایجاد می‌شود
- [ ] `getMyTasks` → فیلدهای `creator`، `assignee`، `section` همچنان در پاسخ هستند
- [ ] Super Admin در `getMyTasks` → همه وظایف سیستم را می‌بیند
- [ ] پاسخ‌های اصلاح‌شده → فیلد `message` همچنان وجود دارد
- [ ] تمام route‌ها پس از حذف ایمپورت‌های بی‌استفاده → همچنان کار می‌کنند
- [ ] Pool → همان نتایج کوئری‌ها را برمی‌گرداند


---

### Unit Tests

**باگ ۱ — emailService:**
- تست ارسال ایمیل با `taskData` معتبر → `sendEmail` فراخوانی می‌شود
- تست شکست SMTP → خطا throw می‌شود ولی `createTask` پاسخ موفق می‌دهد
- تست بدون `assigned_to` → `sendTaskAssignmentEmail` فراخوانی نمی‌شود

**باگ ۲ — sectionName:**
- mock کردن `client.query` برای برگرداندن `{ name: 'تیم توسعه' }`
- تأیید اینکه `renderEmailTemplate` با `sectionName: 'تیم توسعه'` فراخوانی می‌شود

**باگ ۳ — reorderTasks:**
- تست با آرایه `['id1', 'id2', 'id3']` → UPDATE با position 0, 1, 2 اجرا می‌شود
- تست rollback در صورت خطا
- تست آرایه خالی → خطای `400`

**باگ ۴ — Connection Leak:**
- mock کردن `client.query` برای throw کردن خطا
- تأیید اینکه `client.end()` فراخوانی می‌شود

**باگ ۵ — JWT:**
- تست بارگذاری ماژول بدون `JWT_SECRET` → خطا
- تست با `JWT_SECRET` معتبر → بدون خطا

**باگ ۸ — su-admin Guard:**
- `createUser({ username: 'su-admin', ... })` → پاسخ `400`
- `editUser({ username: 'su-admin', ... })` → پاسخ `400`
- `createUser({ username: 'john', ... })` → پاسخ `201`

**باگ ۱۰ — N+1:**
- mock کردن `pool.query` و شمارش تعداد فراخوانی‌ها
- تأیید که برای ۱۰ وظیفه فقط ۱ کوئری اجرا می‌شود


---

### Property-Based Tests

**Property 1 — ایجاد وظیفه (باگ ۱):**
```
برای هر taskData تصادفی که assigned_to != null و != created_by:
  نتیجه createTask(taskData) باید emailSent == true یا emailError != null باشد
  (هرگز MODULE_NOT_FOUND در لاگ نباشد)
```

**Property 3 — sectionName (باگ ۲):**
```
برای هر sectionId تصادفی معتبر:
  renderEmailTemplate باید با sectionName از نوع string فراخوانی شود
  (هرگز undefined نباشد)
```

**Property 5 — reorderTasks (باگ ۳):**
```
برای هر آرایه تصادفی از taskIdها با طول N > 0:
  پس از reorderTasks، کوئری SELECT با ORDER BY position باید
  دقیقاً همان ترتیب ارسال‌شده را برگرداند
```

**Property 7 — Connection Leak (باگ ۴):**
```
برای هر درخواست که خطای DB تصادفی ایجاد شود:
  client.end() همیشه فراخوانی می‌شود (تعداد open connections ثابت می‌ماند)
```

**Property 13/14 — Rate Limiting (باگ ۷):**
```
برای هر عدد تصادفی n > 10 درخواست login از یک IP در ۱۵ دقیقه:
  درخواست‌های بیشتر از ۱۰ با 429 رد می‌شوند
```

**Property 16 — su-admin Guard (باگ ۸):**
```
برای هر درخواست createUser که username == 'su-admin':
  پاسخ همیشه 400 است (بدون توجه به سایر فیلدها)
```

**Property 20 — N+1 (باگ ۱۰):**
```
برای هر کاربر با N وظیفه تصادفی (N در بازه 0-100):
  تعداد کوئری‌های DB برابر 1 است (نه N*2+1)
```

**Property 21 — Preservation getMyTasks (باگ ۱۰):**
```
برای هر کاربر با N وظیفه:
  پاسخ قبل و بعد از JOIN باید دقیقاً همان ساختار creator/assignee را داشته باشد
```


---

### Integration Tests

**باگ ۱ و ۲ — Email End-to-End:**
- تست کامل: ایجاد section → ایجاد user → ایجاد task با assigned_to
  → بررسی SMTP mock برای دریافت ایمیل با محتوای صحیح
- تست کامل: حذف کاربر از بخش → بررسی ایمیل با `sectionName` صحیح

**باگ ۳ — Reorder با بارگذاری مجدد:**
- تست کامل: `PUT reorder` → `GET getTasksBySection`
  → ترتیب وظایف در پاسخ باید با آرایه ارسال‌شده مطابقت داشته باشد

**باگ ۴ — Connection Pool Exhaustion:**
- تست با ۵۰ درخواست همزمان با خطای DB مصنوعی
  → تعداد اتصالات باز بعد از تمام درخواست‌ها باید صفر باشد

**باگ ۶ — Socket.IO CORS End-to-End:**
- تست اتصال از دامنه مجاز (مثلاً `http://localhost:5173`) → موفق
- تست اتصال از دامنه نامجاز (مثلاً `http://evil.com`) → رد می‌شود

**باگ ۹ — Pool Performance:**
- اجرای ۱۰۰ درخواست متوالی → بررسی زمان پاسخ با Pool در مقابل new Client
- بررسی تعداد اتصالات همزمان: با Pool ≤ 20، با Client قدیمی → N

**باگ ۱۰ — N+1 با داده واقعی:**
- ایجاد ۵۰ وظیفه برای کاربر
- فعال‌سازی لاگ کوئری PostgreSQL
- فراخوانی `GET /api/tasks/my` → شمارش کوئری‌ها باید ≤ 2 باشد

**باگ ۱۱ — Response Format Consistency:**
- تست تمام اندپوینت‌های اصلاح‌شده → همه باید شامل `{ success, message }` باشند

**باگ ۷ — Rate Limiting End-to-End:**
- ارسال ۱۵ درخواست login از یک IP (با Supertest)
  → درخواست‌های ۱۱ تا ۱۵ باید `429` برگردانند

---

*پایان سند طراحی فنی*
