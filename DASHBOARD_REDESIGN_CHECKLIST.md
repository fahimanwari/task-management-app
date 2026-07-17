# 📊 Dashboard Redesign Checklist
**الهام از: Linear, Asana, ClickUp, Notion**
**هدف: حذف react-grid-layout → Static clean grid مثل Asana**

## مشکلات فعلی
- ❌ react-grid-layout → widgets بهم ریخته، scroll ناخواسته
- ❌ همه widgets در یک ستون — بدون layout دو/سه ستونه
- ❌ ارتفاع ثابت با rowHeight=80 — محتوا کوتاه یا بریده می‌شود
- ❌ Drag & resize — گیج‌کننده برای کاربر

## راه‌حل: Static CSS Grid (مثل Asana Home)

### Layout نهایی (Desktop):
```
┌─────────────────────────────────────────────────┐
│  Welcome + Progress Bar            (full width)  │
├──────────────┬──────────────┬───────────────────┤
│ Summary Card │ Summary Card │ Summary Card (x4) │
├──────────────┴──────────────┴───────────────────┤
│  My Tasks (2/3)              │ Projects (1/3)   │
├──────────────────────────────┤                   │
│  Activity (2/3)              │ Notifs (1/3)     │
├──────────────────────────────┴───────────────────┤
│  Shortcuts (full width)                          │
└─────────────────────────────────────────────────┘
```

## ✅ چک لیست اجرا

### فاز ۱ — حذف react-grid-layout ✅
- [x] 1.1 حذف import react-grid-layout از Dashboard.jsx
- [x] 1.2 حذف layouts state و handleLayoutChange
- [x] 1.3 ساختار CSS Grid ساده

### فاز ۲ — Static Grid Layout ✅
- [x] 2.1 Row 1: WelcomeWidget (full width)
- [x] 2.2 Row 2: SummaryCards (4 col در super admin)
- [x] 2.3 Row 3: MyTasks (7/12) + Projects (5/12)
- [x] 2.4 Row 4: Activity (7/12) + Notifications (5/12)
- [x] 2.5 Row 5: Shortcuts (full width)

### فاز ۳ — Widget height auto ✅
- [x] 3.1 ارتفاع هر widget بر اساس محتوا
- [x] 3.2 overflow: auto فقط داخل widget
- [x] 3.3 min-height برای consistency

### فاز ۴ — Visual polish ✅
- [x] 4.1 Widget header با icon
- [x] 4.2 Hover effect ظریف
- [x] 4.3 Loading skeleton به جای spinner
