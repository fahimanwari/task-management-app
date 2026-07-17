-- Group notifications by project (اعلان‌ها page grouping for super admin /
-- multi-project users). Nullable: system-level notifications have no project.

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS project_id UUID;

CREATE INDEX IF NOT EXISTS idx_notifications_project ON notifications(project_id);
