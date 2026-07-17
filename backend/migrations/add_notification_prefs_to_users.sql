-- Per-user in-app notification preferences.
-- JSONB map of notification type -> boolean, e.g. {"comment": false}.
-- Missing keys mean enabled (default: everything on).
-- Types: assignment | comment | deadline | mention | other

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT '{}'::jsonb;
