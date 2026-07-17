-- Migration: Add User Profile Fields
-- This script adds new profile-related fields to the users table

-- Add new profile fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS first_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS last_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS avatar VARCHAR(500),
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
ADD COLUMN IF NOT EXISTS department VARCHAR(255),
ADD COLUMN IF NOT EXISTS position VARCHAR(255),
ADD COLUMN IF NOT EXISTS location VARCHAR(255),
ADD COLUMN IF NOT EXISTS website VARCHAR(255),
ADD COLUMN IF NOT EXISTS social_links JSONB,
ADD COLUMN IF NOT EXISTS preferences JSONB,
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active',
ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

-- Create index for status field for better performance
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- Create index for department field for filtering
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department);

-- Create index for position field for filtering
CREATE INDEX IF NOT EXISTS idx_users_position ON users(position);

-- Update existing users to have default values
UPDATE users 
SET 
  first_name = COALESCE(first_name, SPLIT_PART(username, '.', 1)),
  last_name = COALESCE(last_name, SPLIT_PART(username, '.', 2)),
  status = COALESCE(status, 'active'),
  updated_at = NOW()
WHERE first_name IS NULL OR last_name IS NULL OR status IS NULL;

-- Add comments to the new columns for documentation
COMMENT ON COLUMN users.first_name IS 'User first name';
COMMENT ON COLUMN users.last_name IS 'User last name';
COMMENT ON COLUMN users.avatar IS 'URL to user avatar image';
COMMENT ON COLUMN users.bio IS 'User biography or description';
COMMENT ON COLUMN users.phone IS 'User phone number';
COMMENT ON COLUMN users.department IS 'User department';
COMMENT ON COLUMN users.position IS 'User job position';
COMMENT ON COLUMN users.location IS 'User location';
COMMENT ON COLUMN users.website IS 'User website URL';
COMMENT ON COLUMN users.social_links IS 'JSON object containing social media links';
COMMENT ON COLUMN users.preferences IS 'JSON object containing user preferences';
COMMENT ON COLUMN users.status IS 'User account status: active, inactive, suspended';
COMMENT ON COLUMN users.last_login IS 'Timestamp of last login';

-- Verify the migration
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'users' 
  AND column_name IN ('first_name', 'last_name', 'avatar', 'bio', 'phone', 'department', 'position', 'location', 'website', 'social_links', 'preferences', 'status', 'last_login')
ORDER BY column_name; 