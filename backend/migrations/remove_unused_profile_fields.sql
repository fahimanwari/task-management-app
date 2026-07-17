-- Migration: Remove Unused Profile Fields
-- This script removes unused profile fields from the users table

-- Remove unused fields
ALTER TABLE users 
DROP COLUMN IF EXISTS employee_id,
DROP COLUMN IF EXISTS job_description,
DROP COLUMN IF EXISTS website,
DROP COLUMN IF EXISTS social_links,
DROP COLUMN IF EXISTS preferences,
DROP COLUMN IF EXISTS last_login;

-- Verify the migration
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'users' 
  AND column_name IN ('id', 'username', 'password', 'email', 'first_name', 'last_name', 'avatar', 'department', 'position', 'status', 'bio', 'phone', 'location', 'created_at', 'updated_at')
ORDER BY column_name;

-- Add comments to the remaining columns for documentation
COMMENT ON COLUMN users.id IS 'Unique user identifier';
COMMENT ON COLUMN users.username IS 'Unique username for login';
COMMENT ON COLUMN users.password IS 'Hashed password';
COMMENT ON COLUMN users.email IS 'User email address';
COMMENT ON COLUMN users.first_name IS 'User first name';
COMMENT ON COLUMN users.last_name IS 'User last name';
COMMENT ON COLUMN users.avatar IS 'URL to user avatar image';
COMMENT ON COLUMN users.department IS 'User department';
COMMENT ON COLUMN users.position IS 'User job position';
COMMENT ON COLUMN users.status IS 'User account status: active, inactive, suspended';
COMMENT ON COLUMN users.bio IS 'User biography or description';
COMMENT ON COLUMN users.phone IS 'User phone number';
COMMENT ON COLUMN users.location IS 'User location';
COMMENT ON COLUMN users.created_at IS 'Account creation timestamp';
COMMENT ON COLUMN users.updated_at IS 'Last update timestamp'; 