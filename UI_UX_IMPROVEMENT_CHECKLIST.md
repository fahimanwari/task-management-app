# UI/UX Expansion Plan — Task Manager Pro
> آخرین به‌روزرسانی: ۵ ژوئیه ۲۰۲۶  
> الهام بصری: **Linear · Asana · ClickUp · Notion · Monday.com · Jira**  
> **قانون طلایی:** هر فاز مستقل است — بعد از هر فاز سیستم کار می‌کند

---

## بخش ۱ — مقایسه با سیستم‌های مشابه و رایج

### ۱.۱ این پروژه در کجای بازار قرار دارد؟

| معیار | **پروژه شما** | **Linear** | **Asana** | **ClickUp** | **Notion** | **Monday.com** | **Jira** |
|-------|--------------|-----------|-----------|-------------|------------|----------------|----------|
| **نوع محصول** | Self-hosted PM + Chat | SaaS Issue Tracker | SaaS Team PM | All-in-one PM | Workspace/Docs | Visual PM Board | Enterprise Agile |
| **Frontend** | React 19 + MUI 7 | React (custom UI) | React | React | React | React | React + Atlaskit |
| **Backend** | Node + Express | Elixir/Rust stack | Proprietary | Proprietary | Proprietary | Proprietary | Java |
| **Real-time** | Socket.IO ✅ | WebSocket ✅ | Polling/WS | WS ✅ | Partial | WS ✅ | Comments only |
| **Chat داخلی** | ✅ کامل | ❌ محدود | ❌ فقط comment | ✅ | ❌ | ❌ | ❌ |
| **Kanban** | ❌ (فقط Table) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Dashboard** | Widget grid ✅ | Minimal sidebar | Home + Portfolio | Custom views | Blocks | Color boards | Gadgets |
| **RBAC** | ۳ سطح ✅ | Team-based | Workspace roles | Spaces/Hierarchy | Page-level | Board roles | Project roles |
| **i18n** | ❌ فقط فارسی | EN + limited | ۲۰+ زبان | ۱۰+ زبان | ۱۰+ زبان | ۱۰+ زبان | ۲۰+ زبان |
| **Design System** | MUI پیش‌فرض | Custom dark/minimal | Friendly/colorful | Dense/modular | Minimal/blocks | Colorful/cards | Enterprise/dense |
| **Mobile UX** | Responsive پایه | ✅ عالی | ✅ عالی | ✅ | ✅ | ✅ | App جدا |
| **Self-hosted** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (DC) |

### ۱.۲ مقایسه Tech Stack (استک‌های رایج مشابه)

| لایه | **پروژه شما (فعلی)** | **استک رایج در SaaS مشابه** | **فاصله / توصیه** |
|------|---------------------|---------------------------|------------------|
| UI Framework | React 19 + MUI 7 | React + Tailwind **یا** custom DS | MUI خوب است؛ نیاز به **Theme سفارشی** دارد |
| State | React Context | Redux/Zustand + React Query | Context کافی است؛ **React Query** برای cache API پیشنهاد می‌شود |
| Routing | React Router 7 | React Router / Next.js | ✅ مناسب |
| API Client | `fetch` پراکنده | Axios + interceptors / TanStack Query | `fetchWithAuth` موجود ولی **استفاده نمی‌شود** |
| Real-time | Socket.IO | Socket.IO / Ably / Pusher | ✅ در سطح خوب |
| i18n | Hardcoded فارسی | react-i18next / FormatJS | ❌ **باید اضافه شود** (فاز ۰) |
| Styling | `sx` + CSS پراکنده | Design tokens + Tailwind/CSS vars | ❌ Design System ندارد |
| TypeScript | ❌ JavaScript | TypeScript (اکثر SaaS) | اختیاری — فعلاً JS کافی است |
| Testing | ❌ | Vitest + Playwright | بعد از UI/UX |

### ۱.۳ نقاط قوت نسبت به رقبا

| قابلیت | وضعیت | مقایسه |
|--------|--------|--------|
| **Chat real-time پروژه‌ای** | ✅ کامل | Linear/Asana/Jira این سطح chat ندارند |
| **Self-hosted + PostgreSQL** | ✅ | کنترل کامل داده — مثل Jira DC |
| **RBAC چندسطحی** | ✅ | Project Admin → Section access |
| **Audit log** | ✅ | سطح enterprise |
| **Widget Dashboard** | ✅ | شبیه Monday/ClickUp |
| **ایمیل دوزبانه backend** | ✅ (fa/en templates) | frontend هنوز fa-only |

### ۱.۴ شکاف‌های اصلی UI/UX (Gap Analysis)

| # | شکاف | Linear | Asana | ClickUp | اولویت |
|---|------|--------|-------|---------|--------|
| G1 | Design System یکپارچه | Dark minimal | Colorful cards | Dense modular | 🔴 بحرانی |
| G2 | Sidebar/Nav حرفه‌ای | Icon sidebar | Left nav + search | Spaces tree | 🔴 بحرانی |
| G3 | Kanban Board | ✅ | ✅ | ✅ | 🔴 بحرانی |
| G4 | Command Palette (⌘K) | ✅ | ✅ | ✅ | 🟠 بالا |
| G5 | Global Search | ✅ | ✅ | ✅ | 🟠 بالا |
| G6 | Skeleton Loading | ✅ | ✅ | ✅ | 🟠 بالا |
| G7 | Empty States طراحی‌شده | ✅ | ✅ | ✅ | 🟠 بالا |
| G8 | i18n (EN + FA) | EN | Multi | Multi | 🔴 بحرانی |
| G9 | Notifications واقعی | ✅ | ✅ | ✅ | 🟠 بالا |
| G10 | Keyboard shortcuts | ✅ | Partial | ✅ | 🟡 متوسط |
| G11 | Dark/Light mode toggle | Dark default | Both | Both | 🟡 متوسط |
| G12 | Timeline/Gantt view | Cycles | ✅ | ✅ | 🟢 آینده |

### ۱.۵ الگوی بصری هدف (از هر اپ چه می‌گیریم)

```
┌─────────────────────────────────────────────────────────────────┐
│  LINEAR          → Sidebar تیره، typography تمیز، سرعت، ⌘K     │
│  ASANA           → Project cards رنگی، friendly empty states     │
│  CLICKUP         → View switcher (List/Board/Table)، dense info  │
│  NOTION          → Sidebar collapse، breadcrumb، minimal chrome  │
│  MONDAY.COM      → Color-coded status، visual dashboard widgets  │
│  JIRA            → Issue detail panel، activity timeline         │
└─────────────────────────────────────────────────────────────────┘
```

**ترکیب پیشنهادی برای پروژه شما:**
- **Navigation:** Linear-style dark sidebar
- **Dashboard:** Monday-style colorful stat cards + widget grid
- **Tasks:** ClickUp-style Kanban/Table toggle
- **Task Detail:** Jira-style slide-over panel با tabs
- **Projects:** Asana-style card grid
- **Chat:** Slack/Discord-style bubbles (polish فاز ۱۱)
- **Login:** Vercel/Linear split-screen

---

## بخش ۲ — وضعیت فعلی کدبیس

| فایل/بخش | وضعیت | مشکل اصلی | الگوی هدف |
|-----------|--------|-----------|-----------|
| `index.css` | ❌ ضعیف | Template Vite، بدون design tokens | Linear tokens |
| `App.css` | ❌ orphaned | import نشده | حذف یا merge |
| `theme.js` | ❌ وجود ندارد | MUI پیش‌فرض | Custom MUI theme |
| `i18n/` | ❌ وجود ندارد | همه متن‌ها hardcoded فارسی | react-i18next |
| `Header.jsx` | ⚠️ متوسط | بدون search، avatar، language switch | Linear header |
| `Sidebar.jsx` | ❌ ضعیف | ۵ لینk flat، بدون grouping | Linear/Notion sidebar |
| `HomePage.jsx` | ❌ ضعیف | Paper وسط صفحه | Vercel split login |
| `Dashboard.jsx` | ⚠️ متوسط | gradient کهنه، debug box | Monday widgets |
| `ProjectsPage.jsx` | ⚠️ متوسط | list ساده | Asana card grid |
| `TaskList.jsx` | ⚠️ متوسط | فقط Table | ClickUp Kanban+Table |
| `TaskDetails.jsx` | ⚠️ متوسط | Dialog tabs | Jira detail panel |
| `ProjectChatPage.jsx` | ✅ خوب | polish لازم | Slack-style |
| `UserProfilePage.jsx` | ✅ خوب | رنگ‌بندی | Linear profile |
| `NotificationsPage.jsx` | ❌ خالی | placeholder | Asana inbox |

---

## بخش ۳ — Design System هدف

### ۳.۱ Tokens (الهام از Linear + Monday)

```css
/* Primary — Linear Indigo */
--color-primary:       #5E6AD2;
--color-primary-hover: #4F58B8;
--color-primary-light: #EEF0FB;

/* Semantic */
--color-success:  #16A34A;   /* Done — Monday green */
--color-warning:  #D97706;   /* Due soon */
--color-danger:   #DC2626;   /* Overdue — Jira red */
--color-info:     #2563EB;   /* In Progress */

/* Surfaces — Linear dark nav + light content */
--bg-main:     #F8FAFC;      /* صفحه */
--bg-surface:  #FFFFFF;      /* کارت */
--bg-sidebar:  #1E1E2E;      /* nav — Linear dark */
--bg-header:   #FFFFFF;      /* content header (light mode) */
--bg-hover:    #F1F5F9;

/* Borders & Shadows */
--border-subtle:  #E5E7EB;
--border-strong:  #D1D5DB;
--shadow-sm:      0 1px 2px rgba(0,0,0,0.05);
--shadow-md:      0 4px 6px rgba(0,0,0,0.07);
--shadow-lg:      0 10px 15px rgba(0,0,0,0.10);

/* Typography */
--font-sans:  'Inter', system-ui, sans-serif;
--font-rtl:   'Vazirmatn', 'Inter', sans-serif;  /* فارسی */

/* Radius — Linear style */
--radius-sm:   6px;
--radius-md:   8px;
--radius-lg:   12px;
--radius-xl:   16px;
```

### ۳.۲ Typography Scale (Linear-inspired)

| Variant | Size | Weight | Usage |
|---------|------|--------|-------|
| h1 | 24px | 600 | Page title |
| h2 | 20px | 600 | Section title |
| h3 | 16px | 600 | Card title |
| body | 14px | 400 | Default text |
| caption | 12px | 400 | Timestamps, meta |
| label | 11px | 500 | Badges, uppercase labels |

### ۳.۳ Component Patterns

| Component | الگو | مرجع |
|-----------|------|------|
| Sidebar | Dark, grouped, icon+label, collapse | Linear |
| Stat Card | Color accent top border, big number | Monday |
| Task Card | Priority dot, assignee avatar, due date | ClickUp |
| Kanban Column | Header color + count badge | Trello/Linear |
| Detail Panel | Right slide-over, tabs | Jira |
| Command Palette | ⌘K overlay, fuzzy search | Linear |
| Empty State | Icon + title + CTA button | Asana |

---

## بخش ۴ — فازهای اجرا

---

### 🔴 فاز ۰ — i18n: فارسی + English (اولویت: بحرانی)
**زمان: ۹۰ دقیقه | ریسک: متوسط | پیش‌نیاز: همه فازهای بعدی**

> **چرا اول؟** اگر i18n بعد از UI اضافه شود، همه متن‌های hardcoded دوباره باید عوض شوند.

#### معماری پیشنهادی

```
frontend/src/
├── i18n/
│   ├── index.js              ← setup react-i18next
│   ├── locales/
│   │   ├── fa.json           ← فارسی (RTL)
│   │   └── en.json           ← English (LTR)
│   └── LanguageContext.jsx   ← toggle + persist + dir switch
```

#### کتابخانه: `react-i18next` + `i18next`

- [ ] **0.1** نصب: `npm install react-i18next i18next i18next-browser-languagedetector`
- [ ] **0.2** ساخت `frontend/src/i18n/index.js`
  - default language: `fa`
  - fallback: `en`
  - detection: localStorage key `app_language`
- [ ] **0.3** ساخت `locales/fa.json` — استخراج همه متن‌های فارسی فعلی
  - namespaces: `common`, `auth`, `dashboard`, `projects`, `tasks`, `chat`, `profile`, `notifications`, `errors`
- [ ] **0.4** ساخت `locales/en.json` — ترجمه انگلیسی کامل
- [ ] **0.5** ساخت `LanguageContext.jsx`
  - `toggleLanguage()` / `setLanguage('fa'|'en')`
  - تغییر `document.documentElement.lang` و `dir` (rtl/ltr)
  - ذخیره در localStorage
- [ ] **0.6** wrap در `main.jsx`: `I18nextProvider` + `LanguageProvider`
- [ ] **0.7** MUI theme direction dynamic: `createTheme({ direction: lang === 'fa' ? 'rtl' : 'ltr' })`
- [ ] **0.8** `date-fns` locale: `faIR` / `enUS` در DatePicker
- [ ] **0.9** Language Switcher UI:
  - در Header: toggle `FA | EN` یا dropdown
  - در Login page: گوشه بالا
- [ ] **0.10** مهاجرت متن‌ها — اولویت فایل‌ها:
  1. `Sidebar.jsx`, `Header.jsx`, `LoginForm.jsx`
  2. `Dashboard.jsx` + widgets
  3. `ProjectsPage.jsx`, `TaskList.jsx`, `TaskForm.jsx`
  4. `ChatBox.jsx`, `NotificationsPage.jsx`
  5. Error messages و Snackbarها
- [ ] **0.11** Backend: پیام‌های API فارسی — **فاز بعد** (optional)
  - فعلاً frontend i18n کافی است؛ backend errors را frontend translate می‌کند

**✅ نتیجه:** سیستم دوزبانه FA/EN با RTL/LTR خودکار

---

### 🔴 فاز ۱ — Design System پایه
**زمان: ۳۰ دقیقه | ریسک: صفر | پیش‌نیاز: فاز ۰ (برای direction dynamic)**

- [ ] **1.1** فونت Inter در `index.html` ✅ (موجود)
- [ ] **1.2** اضافه کردن Vazirmatn برای فارسی:
  ```html
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  ```
- [ ] **1.3** بازنویسی `frontend/src/index.css` با CSS Variables (بخش ۳.۱)
- [ ] **1.4** ساخت `frontend/src/theme.js`:
  - `createTheme` با tokens بخش ۳
  - `direction` dynamic از LanguageContext
  - typography: Inter (en) / Vazirmatn (fa)
  - component overrides: Button, Card, Paper, AppBar
- [ ] **1.5** اعمال `ThemeProvider` + `CssBaseline` در `main.jsx`
- [ ] **1.6** حذف/merge `App.css` orphaned

**✅ نتیجه:** پایه بصری یکپارچه — مثل Linear design tokens

---

### 🔴 فاز ۲ — Sidebar (Linear-style)
**زمان: ۴۵ دقیقه | ریسک: کم**

**فایل:** `frontend/src/components/Sidebar.jsx`

- [ ] **2.1** پس‌زمینه `#1E1E2E`، عرض 240px
- [ ] **2.2** Header sidebar: logo + نام سیستم (i18n)
- [ ] **2.3** User block: avatar + name + role badge
- [ ] **2.4** گروه‌بندی منو (i18n keys):
  ```
  [nav.main]       Dashboard, Notifications
  [nav.management] Projects, Users (admin)
  [nav.account]    Profile
  ```
- [ ] **2.5** Active item: `background: rgba(94,106,210,0.15)` + border-right primary
- [ ] **2.6** Hover: `background: rgba(255,255,255,0.05)`
- [ ] **2.7** Collapse toggle (Notion-style) — icon-only mode
- [ ] **2.8** Logout button پایین sidebar
- [ ] **2.9** Language switcher mini در footer sidebar

**✅ نتیجه:** Sidebar شبیه Linear/Notion

---

### 🔴 فاز ۳ — Header (Linear + Asana)
**زمان: ۴۵ دقیقه | ریسک: کم**

**فایل:** `frontend/src/components/Header.jsx`

- [ ] **3.1** Layout: `[☰ toggle] [Breadcrumb] — [Search] [🔔] [Avatar]`
- [ ] **3.2** BreadcrumbNav integration (موجود — polish)
- [ ] **3.3** Global Search bar (placeholder — فاز ۱۳ wiring):
  - UI: `TextField` با ⌘K hint
  - فعلاً navigate به projects با query
- [ ] **3.4** Notification bell + unread badge (اتصال فاز ۱۰)
- [ ] **3.5** User avatar dropdown:
  - Profile, Language, Logout
- [ ] **3.6** Responsive: search مخفی در mobile، FAB search

**✅ نتیجه:** Header شبیه Linear top bar

---

### 🟠 فاز ۴ — Login Page (Vercel/Linear split)
**زمان: ۴۵ دقیقه | ریسک: صفر**

**فایل:** `frontend/src/pages/HomePage.jsx`

- [ ] **4.1** Split-screen layout:
  - Left (40%): brand panel `#1E1E2E → #5E6AD2` gradient
  - Right (60%): login form
- [ ] **4.2** Brand panel (i18n):
  - Logo + app name
  - 3 feature bullets با icons
  - Testimonial یا stats (optional)
- [ ] **4.3** Language switcher گوشه بالا-راست
- [ ] **4.4** Form: Paper با `shadow-lg`, `borderRadius: 12`
- [ ] **4.5** Mobile: فقط form + mini brand header

**✅ نتیجه:** First impression مثل SaaS جهانی

---

### 🟠 فاز ۵ — Dashboard (Monday.com widgets)
**زمان: ۹۰ دقیقه | ریسک: متوسط**

**فایل:** `frontend/src/pages/Dashboard.jsx` + `frontend/src/widgets/*`

- [ ] **5.1** Background: `#F8FAFC`
- [ ] **5.2** Welcome widget: greeting با نام کاربر (i18n + time of day)
- [ ] **5.3** SummaryCards — Monday-style:
  - 4 cards: My Tasks, Overdue, Projects, Notifications
  - Color accent top border per card
  - Big number + label + trend icon
- [ ] **5.4** WidgetWrapper redesign:
  - `border: 1px solid var(--border-subtle)`
  - `borderRadius: 12`, `shadow-sm`
  - حذف gradient کهنه
- [ ] **5.5** Skeleton loading (Linear-style shimmer)
- [ ] **5.6** Empty state: icon + CTA "Create your first project"
- [ ] **5.7** حذف debug box
- [ ] **5.8** Widget titles i18n

**✅ نتیجه:** Dashboard شبیه Monday.com home

---

### 🟠 فاز ۶ — Project Cards (Asana-style)
**زمان: ۶۰ دقیقه | ریسک: کم**

**فایل:** `frontend/src/components/ProjectList.jsx`

- [ ] **6.1** Grid layout: 3 columns (responsive 1/2/3)
- [ ] **6.2** Card design:
  - Color header strip (hash from project name)
  - Project name (h3)
  - Description truncated (2 lines)
  - Meta row: sections count, tasks count, members
  - Role badge (Admin/Member)
  - Action menu (⋮): Edit, Chat, Archive, Delete
- [ ] **6.3** Hover: `translateY(-2px)` + `shadow-md`
- [ ] **6.4** Empty state: illustration + "Create Project" CTA
- [ ] **6.5** Filter/search bar بالای grid
- [ ] **6.6** i18n همه labels

**✅ نتیجه:** Projects شبیه Asana project list

---

### 🔴 فاز ۷ — Task Views (ClickUp Kanban + Table)
**زمان: ۱۲۰ دقیقه | ریسک: متوسط**

**فایل:** `frontend/src/components/TaskList.jsx`

- [ ] **7.1** View switcher toolbar (ClickUp-style):
  ```
  [⊞ Board] [≡ List] [+ Filter] [+ Sort]
  ```
- [ ] **7.2** Kanban Board — 3 columns:
  | Column | Color | i18n key |
  |--------|-------|----------|
  | Todo | `#6B7280` | `tasks.status.todo` |
  | In Progress | `#2563EB` | `tasks.status.in_progress` |
  | Done | `#16A34A` | `tasks.status.done` |
- [ ] **7.3** Task card:
  - Title, priority dot, assignee avatar, due date
  - Overdue: red border
  - Drag between columns → PATCH status API
- [ ] **7.4** Table view polish:
  - Sticky header, zebra rows, hover highlight
  - Sortable columns
- [ ] **7.5** Filter bar: status, priority, assignee, search
- [ ] **7.6** Skeleton loading
- [ ] **7.7** i18n

**✅ نتیجه:** Task management شبیه ClickUp/Linear

---

### 🟡 فاز ۸ — Task Detail Panel (Jira-style)
**زمان: ۹۰ دقیقه | ریسک: کم**

**فایل:** `frontend/src/components/TaskDetails.jsx`

- [ ] **8.1** تبدیل Dialog به **right slide-over panel** (Jira pattern)
  - `Drawer anchor="right" width={560}`
  - یا Dialog `maxWidth="md"` با layout بهتر
- [ ] **8.2** Header: title editable inline + status dropdown + priority
- [ ] **8.3** Meta sidebar: assignee, due date, created, section
- [ ] **8.4** Tabs: Comments | Attachments | Activity (i18n)
- [ ] **8.5** Comments: avatar + name + time + text (thread style)
- [ ] **8.6** Activity: vertical timeline (Jira pattern)
- [ ] **8.7** Fix duplicate `component="div"` bug

**✅ نتیجه:** Task detail شبیه Jira issue view

---

### 🟡 فاز ۹ — Profile Page
**زمان: ۴۵ دقیقه | ریسک: کم**

- [ ] **9.1** Header gradient: `#1E1E2E → #5E6AD2`
- [ ] **9.2** Stats cards: projects count, assigned tasks
- [ ] **9.3** Change Password section (API موجود)
- [ ] **9.4** Language preference در profile
- [ ] **9.5** i18n

---

### 🟠 فاز ۱۰ — Notifications (Asana Inbox)
**زمان: ۹۰ دقیقه | ریسک: کم**

**API:** `GET /api/dashboard/notifications`

- [ ] **10.1** Inbox layout: grouped by date (Today, Yesterday, Earlier)
- [ ] **10.2** Notification item:
  - Type icon (assignment, comment, deadline, mention)
  - Text (i18n templates)
  - Timestamp (relative: "2 hours ago")
  - Unread dot
- [ ] **10.3** "Mark all as read" button
- [ ] **10.4** Empty state
- [ ] **10.5** Header badge sync

---

### 🟢 فاز ۱۱ — Chat Polish (Slack-style)
**زمان: ۶۰ دقیقه | ریسک: کم**

- [ ] **11.1** Message bubbles: own=primary, others=surface+border
- [ ] **11.2** Timestamp subtle
- [ ] **11.3** Connection indicator (online/offline dot)
- [ ] **11.4** Remove 30+ console.log (dev-only wrap)
- [ ] **11.5** Replace `window.confirm` با MUI Dialog
- [ ] **11.6** i18n chat UI strings

---

### 🟢 فاز ۱۲ — Bug Fixes & Polish
**زمان: ۶۰ دقیقه | ریسک: کم**

- [ ] **12.1** Fix `Typography component="div"` duplicate در TaskDetails
- [ ] **12.2** Fix `TableCell` duplicate component در TaskList
- [ ] **12.3** Skeleton loaders: Projects, Tasks, Dashboard
- [ ] **12.4** Custom scrollbar styling
- [ ] **12.5** Focus outline با primary color
- [ ] **12.6** Page transition animation (fade-in)
- [ ] **12.7** `window.confirm` → MUI Dialog (global)

---

### 🟡 فاز ۱۳ — Command Palette + Global Search (Linear ⌘K)
**زمان: ۹۰ دقیقه | ریسک: متوسط | اختیاری ولی توصیه‌شده**

- [ ] **13.1** `CommandPalette.jsx` — modal overlay
- [ ] **13.2** Keyboard shortcut: `Ctrl+K` / `Cmd+K`
- [ ] **13.3** Search across: projects, tasks, pages, actions
- [ ] **13.4** Recent items section
- [ ] **13.5** Action shortcuts: "Create task", "Go to dashboard"
- [ ] **13.6** Fuzzy search (simple includes match)
- [ ] **13.7** i18n

**✅ نتیجه:** Power-user UX مثل Linear

---

### 🟢 فاز ۱۴ — Dark Mode (اختیاری — آینده)
**زمان: ۱۲۰ دقیقه | ریسک: متوسط**

- [ ] **14.1** Dark theme tokens در `theme.js`
- [ ] **14.2** Toggle در Header/Sidebar
- [ ] **14.3** Persist در localStorage
- [ ] **14.4** Sidebar always dark (Linear pattern)

---

## بخش ۵ — ترتیب اجرا

```
فاز ۰ (i18n FA+EN)     ←── اول — پایه همه متن‌ها
    ↓
فاز ۱ (Design System)  ←── tokens + theme
    ↓
فاز ۲ (Sidebar)        ←── بیشترین impact بصری
    ↓
فاز ۳ (Header)         ←── navigation کامل
    ↓
فاز ۴ (Login)          ←── first impression
    ↓
فاز ۵ (Dashboard)      ←── صفحه اصلی
    ↓
فاز ۶ (Projects)       ←── Asana cards
    ↓
فاز ۷ (Tasks/Kanban)   ←── قلب سیستم — ClickUp
    ↓
فاز ۸ (Task Detail)    ←── Jira panel
    ↓
فاز ۹ (Profile)
    ↓
فاز ۱۰ (Notifications) ←── Asana inbox
    ↓
فاز ۱۱ (Chat)          ←── Slack polish
    ↓
فاز ۱۲ (Bug Fixes)
    ↓
فاز ۱۳ (⌘K Search)     ←── Linear power feature
    ↓
فاز ۱۴ (Dark Mode)     ←── optional
```

---

## بخش ۶ — قوانین اجرا

### ✅ تغییر می‌کند
- CSS, sx props, theme, layout
- متن‌ها → i18n keys
- Visual components (styling only)
- Empty states, skeletons, animations

### ✋ تغییر نمی‌کند
- API endpoints و request/response
- Routes
- Authentication logic
- MembershipContext / SocketContext internals
- Backend (جز i18n error messages — optional later)

---

## بخش ۷ — ساختار فایل‌های جدید

```
frontend/src/
├── i18n/
│   ├── index.js
│   ├── LanguageContext.jsx
│   └── locales/
│       ├── fa.json
│       └── en.json
├── theme.js                    ← NEW
├── components/
│   ├── Sidebar.jsx             ← REDESIGN
│   ├── Header.jsx              ← REDESIGN
│   ├── CommandPalette.jsx      ← NEW (فاز ۱۳)
│   ├── LanguageSwitcher.jsx    ← NEW (فاز ۰)
│   ├── EmptyState.jsx          ← NEW (shared)
│   └── SkeletonLoader.jsx      ← NEW (shared)
└── pages/
    └── ... (styling updates)
```

---

## بخش ۸ — نمونه i18n Keys

```json
// fa.json
{
  "common": {
    "appName": "سامانه مدیریت تسک",
    "save": "ذخیره",
    "cancel": "لغو",
    "delete": "حذف",
    "loading": "در حال بارگذاری..."
  },
  "nav": {
    "dashboard": "داشبورد",
    "projects": "پروژه‌ها",
    "users": "کاربران",
    "notifications": "اعلان‌ها",
    "profile": "پروفایل"
  },
  "auth": {
    "login": "ورود",
    "username": "نام کاربری",
    "password": "رمز عبور",
    "forgotPassword": "فراموشی رمز عبور"
  },
  "tasks": {
    "status": {
      "todo": "انجام نشده",
      "in_progress": "در حال انجام",
      "done": "انجام شده"
    },
    "priority": {
      "low": "کم",
      "medium": "متوسط",
      "high": "بالا"
    }
  }
}
```

```json
// en.json
{
  "common": {
    "appName": "Task Manager Pro",
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "loading": "Loading..."
  },
  "nav": {
    "dashboard": "Dashboard",
    "projects": "Projects",
    "users": "Users",
    "notifications": "Notifications",
    "profile": "Profile"
  },
  "auth": {
    "login": "Sign In",
    "username": "Username",
    "password": "Password",
    "forgotPassword": "Forgot password?"
  },
  "tasks": {
    "status": {
      "todo": "To Do",
      "in_progress": "In Progress",
      "done": "Done"
    },
    "priority": {
      "low": "Low",
      "medium": "Medium",
      "high": "High"
    }
  }
}
```

---

## بخش ۹ — پیشرفت

```
فاز ۰  ✅ i18n (FA + EN) — هسته + Chat + SectionManagement
فاز ۱  ✅ Design System
فاز ۲  ✅ Sidebar (Linear)
فاز ۳  ✅ Header
فاز ۴  ✅ Login (Vercel split)
فاز ۵  ✅ Dashboard (Monday) — AppLayout + Empty state + i18n
فاز ۶  ✅ Projects (Asana cards)
فاز ۷  ✅ Tasks/Kanban (ClickUp)
فاز ۸  ✅ Task Detail (Jira) — Drawer slide-over + i18n
فاز ۹  ✅ Profile — AppLayout + redesign
فاز ۱۰ ✅ Notifications — UI واقعی + API
فاز ۱۱ 🔄 Chat (Slack) — i18n + devLog؛ polish جزئی باقی
فاز ۱۲ ✅ Bug Fixes — TaskDetails + console.log cleanup
فاز ۱۳ ⬜ Command Palette (Linear ⌘K)
فاز ۱۴ ⬜ Dark Mode (optional)

پیشرفت: 11/15 فاز (~73%)
```

---

## 🚀 شروع

برای شروع بگو:
> **"فاز ۰ را شروع کن"** (i18n + English)
> **"فاز ۱ را شروع کن"** (Design System)
> **"همه فازهای UI را اجرا کن"**

هر فاز مستقل است. بعد از هر فاز سیستم کار می‌کند.
