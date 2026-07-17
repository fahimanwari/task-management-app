-- Add position column to tasks table for ordering support
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS position INTEGER DEFAULT 0;

-- Initialize existing tasks with position = 0
UPDATE tasks SET position = 0 WHERE position IS NULL;
