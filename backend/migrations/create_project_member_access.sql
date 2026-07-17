-- Project-level default member access.
-- Sections are created daily (one per day per branch/project), so granting
-- read_only / read_write per section every day does not scale. A row here
-- means: this user gets this access level on EVERY section of the project —
-- existing sections are backfilled on assignment, and future sections are
-- materialized automatically at section-creation time.
CREATE TABLE IF NOT EXISTS project_member_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_level VARCHAR(20) NOT NULL CHECK (access_level IN ('read_only', 'read_write')),
  created_by UUID,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_member_access_user ON project_member_access (user_id);
CREATE INDEX IF NOT EXISTS idx_project_member_access_project ON project_member_access (project_id);
