ALTER TABLE section_memberships
ADD COLUMN IF NOT EXISTS access_level VARCHAR(20) NOT NULL DEFAULT 'read_only' CHECK (access_level IN ('read_only', 'read_write', 'admin')); 