# Notification System — Checklist / چک‌لیست سیستم اعلان‌ها

Last updated: 2026-07-10

## 1. Why اعلان‌ها was empty (root cause analysis)

The UI (page, dashboard widget, header bell) was fully built, but the middle
layer never existed:

| Piece | State before | State now |
|---|---|---|
| `notifications` DB table | Existed but **0 rows, no code used it** | Used as-is (no schema change) |
| `GET /api/dashboard/notifications` | Stub — always returned `[]` | Real query + `unreadCount` |
| `POST /notifications/read-all` | **Did not exist** (silent 404) | Implemented |
| `POST /notifications/:id/read` | Did not exist | Implemented |
| Dashboard `personal` endpoint | Hardcoded `notifications: []` | Returns latest 10 |
| Header bell badge | Hardcoded `badgeContent={0}` | Live count + socket push |
| Notification producers | **None** — no event ever created a row | 7 producers wired (see §3) |
| Overdue job (`notifyOverdue.js`) | Existed but **never scheduled**; email-only | Scheduled hourly; also creates in-app notifications |

So: nothing was "broken" — the pipeline simply had no producer, no reader,
and no transport. All existing pieces (table, UI, email service, overdue job)
were **reused, not duplicated**.

## 2. How popular platforms do it (design reference)

Asana / Trello / Jira / Slack converge on the same rules, which we follow:

- **Notify people, not actions**: a notification targets a specific person
  affected by someone else's action. ✅ implemented
- **Never notify the actor about their own action.** ✅ enforced centrally in
  `notificationService.notify()`
- **Persistent + real-time**: stored in DB (inbox survives reload) and pushed
  live over the socket. ✅ `notification:new` to personal room `user_<id>`
- **Unread state** with badge count, mark-one-read on click, mark-all-read. ✅
- **Click-through**: each notification links to the place it happened. ✅ `link` column
- **Channel separation**: chat messages get chat badges/toasts, NOT inbox
  notifications (Slack does not put every message in your mentions inbox). ✅
- **Digest/dedup for time-based alerts**: overdue reminders at most once per
  task per 24h. ✅ `existsRecent()` check

## 3. Which events NEED a notification (implemented ✅)

Coverage is **role-aware**: regular users are notified about what affects them
directly; **project admins additionally receive all activity inside their
project** (tasks, sections, memberships) so they can track the project state.
The actor is always excluded, and overlapping recipients (e.g. an admin who is
also the task creator) receive exactly one notification.

### Personal (affects you directly)

| # | Event | Recipient(s) | Type | Producer |
|---|---|---|---|---|
| 1 | Task assigned to you (create/assign/update) | assignee | `assignment` | `createTask`, `assignTask`, `updateTask` |
| 2 | Status change on your task | creator + assignee | `other` | `changeTaskStatus` |
| 3 | Comment on your task | creator + assignee | `comment` | `addComment` |
| 4 | File attached to your task | creator + assignee | `other` | `addAttachment` |
| 5 | Your task is overdue | assignee | `deadline` | `notifyOverdue` job (hourly, deduped 24h) |
| 6 | You were made Project Admin | the user | `assignment` | `assignUserToProject` |
| 7 | You were added to a section | the user | `assignment` | `assignUserToSection` |
| 8 | Your section access level changed | the user | `other` | `updateSectionMembership` |
| 9 | You were removed from a project/section | the user | `other` | `removeUserFromProject/Section` |
| 10 | A project you were in was deleted | all its members | `other` | `deleteProject` |

### Project-admin awareness (everything inside their project)

| # | Event | Recipient(s) | Producer |
|---|---|---|---|
| 11 | Task created in the project | project admins | `createTask` |
| 12 | Task updated / deleted | admins + creator + assignee | `updateTask`, `deleteTask` |
| 13 | Task assigned to someone | project admins | `assignTask` |
| 14 | Task status changed | admins + creator + assignee | `changeTaskStatus` |
| 15 | Comment / attachment on any project task | admins + creator + assignee | `addComment`, `addAttachment` |
| 16 | Section created / updated / deleted | project admins (+ members on delete) | `sectionController` |
| 17 | Member added / removed in a section | project admins | `assignUserToSection`, `removeUserFromSection` |
| 18 | New Project Admin added / removed | other project admins | `assignUserToProject`, `removeUserFromProject` |
| 19 | Project details edited | project admins | `editProject` |

All messages are bilingual (`message` = English, `message_fa` = Farsi); the UI
picks by the active language. Every notification links to the relevant page.

**Super admin** is included in every project's admin fan-out (all events in
§3's second table, across all projects), plus @mentions. Own actions are
never notified, and categories can be muted via the gear icon on اعلان‌ها →
notification preferences. If the volume ever becomes noise, disable the
"سایر فعالیت‌های پروژه" (other) category there — assignments/mentions/deadlines
keep flowing.

## 4. Which events should NOT create notifications (deliberate)

| Event | Why not |
|---|---|
| Your own actions | Noise; no platform does this |
| Every chat message | That's the chat unread badge / `ChatNotification` toast's job — putting chat in the inbox buries real notifications |
| Typing / presence events | Transient UI state only |
| Message edited/deleted in chat | Shown in-chat (edited label, «این پیام حذف شد» placeholder) + admin audit log |
| Task reorder / drag-drop | Cosmetic; no one is "affected" |
| Viewing/reading actions | Never notification-worthy |
| Admin audit events (member removed from chat, etc.) | Covered by the audit log modal, which is the right surface for admins |

## 5. Architecture (as implemented)

```
producer (controller/job)
  └─ notificationService.notify(recipient, {type, message, message_fa, link, actorId, entity})
       ├─ INSERT INTO notifications            ← persistent inbox
       └─ io.to('user_<recipient>').emit('notification:new', n)   ← live push
frontend
  ├─ Header bell: fetch unreadCount on mount + increments on socket push,
  │   resets via 'notifications:read-all'/'read-one' window events
  ├─ /notifications page: list, mark-all-read, click → mark read + navigate(link)
  └─ Dashboard NotificationsWidget: latest 10 from /api/dashboard/personal
```

Types the UI styles: `assignment`, `comment`, `deadline`, `mention`, `other`.

## 6. Remaining / future work

- [x] `mention` type: `@username` in chat messages and task comments →
      notifies the mentioned user (only if they can access the project;
      mentioned users are excluded from the generic comment fan-out)
- [x] Notification when you are REMOVED from a project/section — done (round 2)
- [x] Deadline *approaching*: assignees are reminded when a task is due within
      24h (in-app only; email stays reserved for actually-overdue tasks)
- [x] Pruning job: daily delete of read notifications older than 90 days and
      unread older than 180 days (`notificationService.pruneOld`)
- [x] Per-user preferences: `users.notification_prefs` JSONB, enforced
      centrally in `notificationService.notify()`; editable via the gear icon
      on the اعلان‌ها page (GET/PUT `/api/profile/me/notification-prefs`);
      types: assignment / comment / deadline / mention / other
- [ ] Browser (Web Push) notifications when the tab is closed
- [ ] Mention autocomplete in the chat input (plain-text `@username` works)
- [ ] Fix SMTP credentials in `backend/.env` — all email notifications
      currently fail with `535 BadCredentials` (in-app ones work regardless)
