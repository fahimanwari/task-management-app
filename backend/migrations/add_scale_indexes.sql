-- Scale hardening: FK / hot-path indexes.
-- With one section created per project per day (~365/year) plus daily tasks,
-- every list/report query filters on these columns — without indexes each
-- becomes a sequential scan that degrades over the year.

-- Sections of a project (sections list, reports, access checks)
CREATE INDEX IF NOT EXISTS idx_sections_project ON sections (project_id);
CREATE INDEX IF NOT EXISTS idx_sections_project_order ON sections (project_id, "order");

-- Tasks (task lists, per-user reports, deadline jobs)
CREATE INDEX IF NOT EXISTS idx_tasks_section ON tasks (section_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks (assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks (due_date) WHERE due_date IS NOT NULL;

-- Membership lookups (every request's access check)
CREATE INDEX IF NOT EXISTS idx_section_memberships_user ON section_memberships (user_id);
CREATE INDEX IF NOT EXISTS idx_project_memberships_user ON project_memberships (user_id);

-- Task sub-resources
CREATE INDEX IF NOT EXISTS idx_task_comments_task ON task_comments (task_id);
CREATE INDEX IF NOT EXISTS idx_task_attachments_task ON task_attachments (task_id);
CREATE INDEX IF NOT EXISTS idx_task_activities_task ON task_activities (task_id, created_at DESC);

-- Chat history pagination
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_created ON project_chat_messages (chat_id, created_at DESC);

-- Audit queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs (resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
