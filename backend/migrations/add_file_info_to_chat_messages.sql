-- Migration: Add file information columns to project_chat_messages table
-- Date: 2024-01-XX
-- Description: Add columns to store original filename, file size, and mimetype for better file handling

-- Add original_filename column
ALTER TABLE project_chat_messages ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255);

-- Add file_size column
ALTER TABLE project_chat_messages ADD COLUMN IF NOT EXISTS file_size INTEGER;

-- Add mimetype column
ALTER TABLE project_chat_messages ADD COLUMN IF NOT EXISTS mimetype VARCHAR(100);

-- Create index on original_filename for better performance
CREATE INDEX IF NOT EXISTS idx_project_chat_messages_original_filename ON project_chat_messages(original_filename);

-- Create index on mimetype for filtering
CREATE INDEX IF NOT EXISTS idx_project_chat_messages_mimetype ON project_chat_messages(mimetype);

-- Update existing records to extract filename from file_url (if needed)
UPDATE project_chat_messages 
SET original_filename = SUBSTRING(file_url FROM '/([^/]+)$')
WHERE file_url IS NOT NULL AND original_filename IS NULL;

-- Add comments for documentation
COMMENT ON COLUMN project_chat_messages.original_filename IS 'Original filename of the uploaded file';
COMMENT ON COLUMN project_chat_messages.file_size IS 'Size of the uploaded file in bytes';
COMMENT ON COLUMN project_chat_messages.mimetype IS 'MIME type of the uploaded file'; 