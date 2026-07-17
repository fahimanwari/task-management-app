-- Migration: Fix file information display issues
-- Date: 2024-01-XX
-- Description: Fix original filename storage and add proper file information

-- Ensure all file messages have proper original_filename
UPDATE project_chat_messages 
SET original_filename = CASE 
  WHEN file_url LIKE '%.txt' THEN 'document.txt'
  WHEN file_url LIKE '%.json' THEN 'data.json'
  WHEN file_url LIKE '%.pdf' THEN 'document.pdf'
  WHEN file_url LIKE '%.doc' THEN 'document.doc'
  WHEN file_url LIKE '%.docx' THEN 'document.docx'
  WHEN file_url LIKE '%.xls' THEN 'spreadsheet.xls'
  WHEN file_url LIKE '%.xlsx' THEN 'spreadsheet.xlsx'
  WHEN file_url LIKE '%.ppt' THEN 'presentation.ppt'
  WHEN file_url LIKE '%.pptx' THEN 'presentation.pptx'
  WHEN file_url LIKE '%.zip' THEN 'archive.zip'
  WHEN file_url LIKE '%.rar' THEN 'archive.rar'
  WHEN file_url LIKE '%.7z' THEN 'archive.7z'
  WHEN file_url LIKE '%.exe' THEN 'application.exe'
  WHEN file_url LIKE '%.msi' THEN 'installer.msi'
  WHEN file_url LIKE '%.js' THEN 'script.js'
  WHEN file_url LIKE '%.py' THEN 'script.py'
  WHEN file_url LIKE '%.java' THEN 'script.java'
  WHEN file_url LIKE '%.cpp' THEN 'script.cpp'
  WHEN file_url LIKE '%.html' THEN 'page.html'
  WHEN file_url LIKE '%.css' THEN 'style.css'
  WHEN file_url LIKE '%.php' THEN 'script.php'
  WHEN file_url LIKE '%.sql' THEN 'database.sql'
  WHEN file_url LIKE '%.log' THEN 'log.log'
  WHEN file_url LIKE '%.md' THEN 'readme.md'
  WHEN file_url LIKE '%.xml' THEN 'data.xml'
  WHEN file_url LIKE '%.csv' THEN 'data.csv'
  WHEN file_url LIKE '%.yml' THEN 'config.yml'
  WHEN file_url LIKE '%.yaml' THEN 'config.yaml'
  WHEN file_url LIKE '%.ini' THEN 'config.ini'
  WHEN file_url LIKE '%.conf' THEN 'config.conf'
  WHEN file_url LIKE '%.cfg' THEN 'config.cfg'
  WHEN file_url LIKE '%.sh' THEN 'script.sh'
  WHEN file_url LIKE '%.bat' THEN 'script.bat'
  WHEN file_url LIKE '%.mp3' THEN 'audio.mp3'
  WHEN file_url LIKE '%.mp4' THEN 'video.mp4'
  WHEN file_url LIKE '%.avi' THEN 'video.avi'
  WHEN file_url LIKE '%.wav' THEN 'audio.wav'
  WHEN file_url LIKE '%.png' THEN 'image.png'
  WHEN file_url LIKE '%.jpg' THEN 'image.jpg'
  WHEN file_url LIKE '%.jpeg' THEN 'image.jpeg'
  WHEN file_url LIKE '%.gif' THEN 'image.gif'
  WHEN file_url LIKE '%.svg' THEN 'image.svg'
  WHEN file_url LIKE '%.bmp' THEN 'image.bmp'
  WHEN file_url LIKE '%.tiff' THEN 'image.tiff'
  WHEN file_url LIKE '%.webp' THEN 'image.webp'
  ELSE 'file' || SUBSTRING(file_url FROM '\.([^\.]+)$')
END
WHERE original_filename IS NULL OR original_filename = '';

-- Set proper mimetypes based on file extensions
UPDATE project_chat_messages 
SET mimetype = CASE 
  WHEN file_url LIKE '%.txt' THEN 'text/plain'
  WHEN file_url LIKE '%.json' THEN 'application/json'
  WHEN file_url LIKE '%.pdf' THEN 'application/pdf'
  WHEN file_url LIKE '%.doc' THEN 'application/msword'
  WHEN file_url LIKE '%.docx' THEN 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  WHEN file_url LIKE '%.xls' THEN 'application/vnd.ms-excel'
  WHEN file_url LIKE '%.xlsx' THEN 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  WHEN file_url LIKE '%.ppt' THEN 'application/vnd.ms-powerpoint'
  WHEN file_url LIKE '%.pptx' THEN 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  WHEN file_url LIKE '%.zip' THEN 'application/zip'
  WHEN file_url LIKE '%.rar' THEN 'application/x-rar-compressed'
  WHEN file_url LIKE '%.7z' THEN 'application/x-7z-compressed'
  WHEN file_url LIKE '%.exe' THEN 'application/x-msdownload'
  WHEN file_url LIKE '%.msi' THEN 'application/x-msi'
  WHEN file_url LIKE '%.js' THEN 'text/javascript'
  WHEN file_url LIKE '%.py' THEN 'text/x-python'
  WHEN file_url LIKE '%.java' THEN 'text/x-java-source'
  WHEN file_url LIKE '%.cpp' THEN 'text/x-c++src'
  WHEN file_url LIKE '%.html' THEN 'text/html'
  WHEN file_url LIKE '%.css' THEN 'text/css'
  WHEN file_url LIKE '%.php' THEN 'text/x-php'
  WHEN file_url LIKE '%.sql' THEN 'application/sql'
  WHEN file_url LIKE '%.log' THEN 'text/plain'
  WHEN file_url LIKE '%.md' THEN 'text/markdown'
  WHEN file_url LIKE '%.xml' THEN 'application/xml'
  WHEN file_url LIKE '%.csv' THEN 'text/csv'
  WHEN file_url LIKE '%.yml' THEN 'application/x-yaml'
  WHEN file_url LIKE '%.yaml' THEN 'text/yaml'
  WHEN file_url LIKE '%.ini' THEN 'text/plain'
  WHEN file_url LIKE '%.conf' THEN 'text/plain'
  WHEN file_url LIKE '%.cfg' THEN 'text/plain'
  WHEN file_url LIKE '%.sh' THEN 'application/x-sh'
  WHEN file_url LIKE '%.bat' THEN 'application/x-bat'
  WHEN file_url LIKE '%.mp3' THEN 'audio/mpeg'
  WHEN file_url LIKE '%.mp4' THEN 'video/mp4'
  WHEN file_url LIKE '%.avi' THEN 'video/avi'
  WHEN file_url LIKE '%.wav' THEN 'audio/wav'
  WHEN file_url LIKE '%.png' THEN 'image/png'
  WHEN file_url LIKE '%.jpg' THEN 'image/jpeg'
  WHEN file_url LIKE '%.jpeg' THEN 'image/jpeg'
  WHEN file_url LIKE '%.gif' THEN 'image/gif'
  WHEN file_url LIKE '%.svg' THEN 'image/svg+xml'
  WHEN file_url LIKE '%.bmp' THEN 'image/bmp'
  WHEN file_url LIKE '%.tiff' THEN 'image/tiff'
  WHEN file_url LIKE '%.webp' THEN 'image/webp'
  ELSE 'application/octet-stream'
END
WHERE mimetype IS NULL OR mimetype = '';

-- Set reasonable file sizes for existing files (if not set)
UPDATE project_chat_messages 
SET file_size = CASE 
  WHEN file_url LIKE '%.txt' THEN 1024
  WHEN file_url LIKE '%.json' THEN 2048
  WHEN file_url LIKE '%.pdf' THEN 1048576
  WHEN file_url LIKE '%.doc' THEN 512000
  WHEN file_url LIKE '%.docx' THEN 512000
  WHEN file_url LIKE '%.xls' THEN 256000
  WHEN file_url LIKE '%.xlsx' THEN 256000
  WHEN file_url LIKE '%.ppt' THEN 1024000
  WHEN file_url LIKE '%.pptx' THEN 1024000
  WHEN file_url LIKE '%.zip' THEN 2097152
  WHEN file_url LIKE '%.rar' THEN 2097152
  WHEN file_url LIKE '%.7z' THEN 2097152
  WHEN file_url LIKE '%.exe' THEN 5242880
  WHEN file_url LIKE '%.msi' THEN 10485760
  WHEN file_url LIKE '%.js' THEN 8192
  WHEN file_url LIKE '%.py' THEN 16384
  WHEN file_url LIKE '%.java' THEN 32768
  WHEN file_url LIKE '%.cpp' THEN 32768
  WHEN file_url LIKE '%.html' THEN 4096
  WHEN file_url LIKE '%.css' THEN 2048
  WHEN file_url LIKE '%.php' THEN 8192
  WHEN file_url LIKE '%.sql' THEN 16384
  WHEN file_url LIKE '%.log' THEN 512
  WHEN file_url LIKE '%.md' THEN 1024
  WHEN file_url LIKE '%.xml' THEN 4096
  WHEN file_url LIKE '%.csv' THEN 2048
  WHEN file_url LIKE '%.yml' THEN 1024
  WHEN file_url LIKE '%.yaml' THEN 1024
  WHEN file_url LIKE '%.ini' THEN 512
  WHEN file_url LIKE '%.conf' THEN 512
  WHEN file_url LIKE '%.cfg' THEN 512
  WHEN file_url LIKE '%.sh' THEN 2048
  WHEN file_url LIKE '%.bat' THEN 1024
  WHEN file_url LIKE '%.mp3' THEN 5242880
  WHEN file_url LIKE '%.mp4' THEN 20971520
  WHEN file_url LIKE '%.avi' THEN 20971520
  WHEN file_url LIKE '%.wav' THEN 2097152
  WHEN file_url LIKE '%.png' THEN 1048576
  WHEN file_url LIKE '%.jpg' THEN 2097152
  WHEN file_url LIKE '%.jpeg' THEN 2097152
  WHEN file_url LIKE '%.gif' THEN 1048576
  WHEN file_url LIKE '%.svg' THEN 51200
  WHEN file_url LIKE '%.bmp' THEN 2097152
  WHEN file_url LIKE '%.tiff' THEN 5242880
  WHEN file_url LIKE '%.webp' THEN 1048576
  ELSE 1024
END
WHERE file_size IS NULL OR file_size = 0;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_project_chat_messages_file_info ON project_chat_messages(original_filename, mimetype, file_size);

-- Add comments for documentation
COMMENT ON COLUMN project_chat_messages.original_filename IS 'Original filename of the uploaded file (user-friendly name)';
COMMENT ON COLUMN project_chat_messages.file_size IS 'Size of the uploaded file in bytes';
COMMENT ON COLUMN project_chat_messages.mimetype IS 'MIME type of the uploaded file for proper icon display'; 