const path = require('path');
const crypto = require('crypto');

// File signatures for content validation
const FILE_SIGNATURES = {
  // Images
  'image/jpeg': ['ffd8ff'],
  'image/png': ['89504e47'],
  'image/gif': ['47494638'],
  'image/webp': ['52494646'],
  'image/bmp': ['424d'],
  'image/tiff': ['49492a00', '4d4d002a'],
  
  // Documents
  'application/pdf': ['25504446'],
  'application/msword': ['d0cf11e0'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['504b0304'],
  'application/vnd.ms-excel': ['d0cf11e0'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['504b0304'],
  'application/vnd.ms-powerpoint': ['d0cf11e0'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['504b0304'],
  
  // Archives
  'application/zip': ['504b0304', '504b0506', '504b0708'],
  'application/x-rar-compressed': ['52617221'],
  'application/x-7z-compressed': ['377abcaf'],
  'application/x-tar': ['7573746172'],
  'application/gzip': ['1f8b08'],
  'application/x-bzip2': ['425a68'],
  
  // Text files
  'text/plain': [], // No signature, validate by content
  'text/csv': [],
  'text/html': [],
  'text/css': [],
  'text/javascript': [],
  'application/json': [],
  'application/xml': [],
  'text/xml': [],
  'application/x-yaml': [],
  'text/yaml': [],
  
  // Code files
  'text/x-python': [],
  'text/x-java-source': [],
  'text/x-c++src': [],
  'text/x-php': [],
  'application/sql': [],
  'text/x-sql': [],
  
  // Media files
  'audio/mpeg': ['494433', 'fffb', 'fff3', 'fff2'],
  'audio/mp3': ['494433', 'fffb', 'fff3', 'fff2'],
  'audio/wav': ['52494646'],
  'audio/ogg': ['4f676753'],
  'video/mp4': ['00000020', '00000018', '0000001c'],
  'video/avi': ['52494646'],
  'video/quicktime': ['00000020', '00000018'],
  'video/x-msvideo': ['52494646']
};

// Allowed file types (SECURE - NO EXECUTABLES)
const ALLOWED_MIME_TYPES = [
  // Images
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff',
  
  // Documents - Microsoft Office
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  
  // Documents - OpenDocument
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
  'application/vnd.oasis.opendocument.presentation',
  
  // Documents - Rich Text
  'application/rtf',
  
  // Text Files
  'text/plain', 'text/csv', 'text/html', 'text/css', 'text/javascript',
  'application/json', 'application/xml', 'text/xml',
  'application/x-yaml', 'text/yaml',
  'text/x-log', 'text/x-markdown', 'text/markdown',
  
  // Code Files
  'text/x-python', 'text/x-java-source', 'text/x-c++src', 'text/x-php',
  'application/sql', 'text/x-sql',
  
  // Archives
  'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed',
  'application/x-tar', 'application/gzip', 'application/x-bzip2',
  
  // Media Files
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg',
  'video/mp4', 'video/avi', 'video/quicktime', 'video/x-msvideo'
];

// Allowed extensions for application/octet-stream (SECURE)
const ALLOWED_EXTENSIONS = [
  // Text and config files
  '.txt', '.log', '.md', '.json', '.xml', '.csv', '.yml', '.yaml', '.ini', '.conf', '.cfg',
  // Code files
  '.js', '.py', '.java', '.cpp', '.c', '.h', '.html', '.css', '.php', '.sql', '.sh', '.bat',
  // Documents
  '.rtf', '.odt', '.ods', '.odp',
  // Archives
  '.tar', '.gz', '.bz2',
  // Data files
  '.dat', '.bin', '.db', '.sqlite'
];

// File size limits
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FILES_PER_USER = 100;
const MAX_STORAGE_PER_USER = 100 * 1024 * 1024; // 100MB per user

/**
 * Validate file content against known signatures
 * @param {Buffer} fileBuffer - File content buffer
 * @param {string} expectedMimeType - Expected MIME type
 * @returns {boolean} - True if content matches expected type
 */
function validateFileContent(fileBuffer, expectedMimeType) {
  if (!fileBuffer || fileBuffer.length === 0) {
    return false;
  }

  const signatures = FILE_SIGNATURES[expectedMimeType];
  if (!signatures || signatures.length === 0) {
    // For files without signatures, do basic content validation
    return validateTextContent(fileBuffer, expectedMimeType);
  }

  const fileSignature = fileBuffer.slice(0, 8).toString('hex').toLowerCase();
  
  return signatures.some(signature => 
    fileSignature.startsWith(signature.toLowerCase())
  );
}

/**
 * Validate text-based file content
 * @param {Buffer} fileBuffer - File content buffer
 * @param {string} mimeType - MIME type
 * @returns {boolean} - True if content is valid
 */
function validateTextContent(fileBuffer, mimeType) {
  try {
    const content = fileBuffer.toString('utf8', 0, Math.min(1024, fileBuffer.length));
    
    // Check for null bytes (binary file)
    if (fileBuffer.includes(0)) {
      return false;
    }
    
    // Specific validations for different text types
    switch (mimeType) {
      case 'application/json':
        try {
          JSON.parse(content);
          return true;
        } catch {
          return false;
        }
      
      case 'text/html':
        // Basic HTML validation
        return content.includes('<') && content.includes('>');
      
      case 'text/css':
        return content.includes('{') || content.includes(';');
      
      case 'text/javascript':
      case 'application/javascript':
        return content.includes('function') || content.includes('var') || content.includes('const');
      
      case 'text/x-python':
        return content.includes('def ') || content.includes('import ') || content.includes('print ');
      
      case 'text/x-java-source':
        return content.includes('public class') || content.includes('import ') || content.includes('package ');
      
      case 'text/x-c++src':
        return content.includes('#include') || content.includes('int main') || content.includes('class ');
      
      case 'text/x-php':
        return content.includes('<?php') || content.includes('<?=') || content.includes('function ');
      
      case 'application/sql':
      case 'text/x-sql':
        return content.toLowerCase().includes('select') || content.toLowerCase().includes('insert') || 
               content.toLowerCase().includes('update') || content.toLowerCase().includes('delete');
      
      default:
        // For other text files, just check if they're readable
        return /^[\x00-\x7F]*$/.test(content) || /^[\u0000-\uFFFF]*$/.test(content);
    }
  } catch (error) {
    return false;
  }
}

/**
 * Validate file extension
 * @param {string} filename - Original filename
 * @param {string} mimeType - MIME type
 * @returns {boolean} - True if extension is allowed
 */
function validateFileExtension(filename, mimeType) {
  const extension = path.extname(filename).toLowerCase();
  
  if (mimeType === 'application/octet-stream') {
    return ALLOWED_EXTENSIONS.includes(extension) || extension === '';
  }
  
  return true; // For known MIME types, extension validation is less critical
}

/**
 * Comprehensive file validation
 * @param {Object} file - File object with buffer, originalname, mimetype, size
 * @param {Object} options - Validation options
 * @returns {Object} - Validation result with success and error message
 */
function validateFile(file, options = {}) {
  const {
    checkContent = true,
    checkSize = true,
    checkType = true,
    maxSize = MAX_FILE_SIZE
  } = options;

  // Basic file check
  if (!file || !file.buffer) {
    return { success: false, error: 'Invalid file object' };
  }

  // Size validation
  if (checkSize && file.size > maxSize) {
    return { 
      success: false, 
      error: `File size exceeds limit of ${Math.round(maxSize / (1024 * 1024))}MB` 
    };
  }

  // Empty file check
  if (file.size === 0) {
    return { success: false, error: 'File is empty' };
  }

  // Type validation
  if (checkType) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return { success: false, error: `File type ${file.mimetype} is not allowed` };
    }

    // Extension validation
    if (!validateFileExtension(file.originalname, file.mimetype)) {
      return { success: false, error: 'File extension is not allowed' };
    }
  }

  // Content validation
  if (checkContent) {
    if (!validateFileContent(file.buffer, file.mimetype)) {
      return { success: false, error: 'File content does not match declared type' };
    }
  }

  return { success: true, error: null };
}

/**
 * Generate secure filename with readable username
 * @param {string} originalname - Original filename
 * @param {string} userId - User ID for uniqueness
 * @returns {string} - Secure filename with username
 */
async function generateSecureFilename(originalname, userId) {
  const timestamp = Date.now();
  const random = crypto.randomBytes(4).toString('hex'); // Shorter random
  const extension = path.extname(originalname);
  const baseName = path.basename(originalname, extension);
  
  // Better sanitization that preserves more of the original name
  const sanitizedBase = baseName
    .replace(/[<>:"/\\|?*]/g, '_')  // Replace invalid filename characters
    .replace(/\s+/g, '_')           // Replace spaces with underscores
    .replace(/[^a-zA-Z0-9_-]/g, '_') // Replace other non-alphanumeric chars
    .substring(0, 30);              // Shorter names for readability
  
  // Get username from database
  let username = 'unknown';
  try {
    const pool = require('../config/pool');
    const result = await pool.query('SELECT username FROM users WHERE id = $1', [userId]);
    if (result.rows.length > 0) {
      username = result.rows[0].username;
    }
  } catch (error) {
    console.error('[FileValidation] Error getting username:', error);
  }
  
  return `${username}_${timestamp}_${random}_${sanitizedBase}${extension}`;
}

/**
 * Check user storage quota
 * @param {string} userId - User ID
 * @param {number} newFileSize - Size of new file
 * @param {Object} db - Database connection
 * @returns {Object} - Quota check result
 */
async function checkStorageQuota(userId, newFileSize, db) {
  try {
    // Get current user storage usage
    const result = await db.query(`
      SELECT COALESCE(SUM(file_size), 0) as total_size, COUNT(*) as file_count
      FROM project_chat_messages 
      WHERE user_id = $1 AND file_size IS NOT NULL
    `, [userId]);

    const currentUsage = parseInt(result.rows[0].total_size) || 0;
    const currentFileCount = parseInt(result.rows[0].file_count) || 0;

    // Check file count limit
    if (currentFileCount >= MAX_FILES_PER_USER) {
      return {
        allowed: false,
        error: `Maximum file count (${MAX_FILES_PER_USER}) reached`
      };
    }

    // Check storage limit
    if (currentUsage + newFileSize > MAX_STORAGE_PER_USER) {
      return {
        allowed: false,
        error: `Storage quota exceeded. Current: ${Math.round(currentUsage / (1024 * 1024))}MB, Limit: ${Math.round(MAX_STORAGE_PER_USER / (1024 * 1024))}MB`
      };
    }

    return {
      allowed: true,
      currentUsage,
      currentFileCount,
      remainingSpace: MAX_STORAGE_PER_USER - currentUsage
    };
  } catch (error) {
    console.error('Error checking storage quota:', error);
    return { allowed: false, error: 'Failed to check storage quota' };
  }
}

/**
 * Clean up orphaned files
 * @param {Object} db - Database connection
 * @returns {Promise<number>} - Number of files cleaned up
 */
async function cleanupOrphanedFiles(db) {
  try {
    // Get all files in uploads directory
    const fs = require('fs').promises;
    const uploadsDir = path.join(__dirname, '../../uploads');
    const files = await fs.readdir(uploadsDir);
    
    // Get all file URLs from database
    const result = await db.query(`
      SELECT DISTINCT file_url 
      FROM project_chat_messages 
      WHERE file_url IS NOT NULL AND deleted_at IS NULL
    `);
    
    const dbFiles = new Set(result.rows.map(row => path.basename(row.file_url)));
    let cleanedCount = 0;
    
    for (const file of files) {
      if (!dbFiles.has(file)) {
        try {
          await fs.unlink(path.join(uploadsDir, file));
          cleanedCount++;
        } catch (error) {
          console.error(`Failed to delete orphaned file ${file}:`, error);
        }
      }
    }
    
    return cleanedCount;
  } catch (error) {
    console.error('Error cleaning up orphaned files:', error);
    return 0;
  }
}

module.exports = {
  validateFile,
  validateFileContent,
  validateFileExtension,
  generateSecureFilename,
  checkStorageQuota,
  cleanupOrphanedFiles,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE,
  MAX_FILES_PER_USER,
  MAX_STORAGE_PER_USER
}; 