-- The live audit_logs table predates the old_values/new_values columns that
-- auditService.js writes (it only has the legacy "details" jsonb column),
-- so every audit INSERT failed with: column "new_values" does not exist.
-- Idempotent: safe to run multiple times.

ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS old_values JSONB,
  ADD COLUMN IF NOT EXISTS new_values JSONB;
