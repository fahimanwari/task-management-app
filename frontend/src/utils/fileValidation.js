// Frontend file validation utility - matches backend validation
// This ensures consistent validation between frontend and backend

// Allowed file types (SECURE - NO EXECUTABLES)
export const ALLOWED_MIME_TYPES = [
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
export const ALLOWED_EXTENSIONS = [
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
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_FILES_PER_USER = 100;
export const MAX_STORAGE_PER_USER = 100 * 1024 * 1024; // 100MB per user

/**
 * Validate file extension
 * @param {string} filename - Original filename
 * @param {string} mimeType - MIME type
 * @returns {boolean} - True if extension is allowed
 */
export function validateFileExtension(filename, mimeType) {
  const extension = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  
  if (mimeType === 'application/octet-stream') {
    return ALLOWED_EXTENSIONS.includes(extension) || extension === '';
  }
  
  return true; // For known MIME types, extension validation is less critical
}

/**
 * Comprehensive file validation for frontend
 * @param {File} file - File object
 * @param {Object} options - Validation options
 * @returns {Object} - Validation result with success and error message
 */
export function validateFile(file, options = {}) {
  const {
    checkSize = true,
    checkType = true,
    maxSize = MAX_FILE_SIZE
  } = options;

  // Basic file check
  if (!file) {
    return { success: false, error: 'No file selected' };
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
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return { success: false, error: `File type ${file.type} is not allowed` };
    }

    // Extension validation
    if (!validateFileExtension(file.name, file.type)) {
      return { success: false, error: 'File extension is not allowed' };
    }
  }

  return { success: true, error: null };
}

/**
 * Get file icon based on MIME type
 * @param {string} filename - File name
 * @param {string} mimetype - MIME type
 * @returns {string} - Emoji icon
 */
export function getFileIcon(filename, mimetype) {
  // Images
  if (mimetype?.startsWith('image/')) return '🖼️';
  
  // Documents
  if (mimetype === 'application/pdf') return '📄';
  if (mimetype?.includes('word')) return '📝';
  if (mimetype?.includes('excel') || mimetype?.includes('spreadsheet')) return '📊';
  if (mimetype?.includes('powerpoint') || mimetype?.includes('presentation')) return '📈';
  if (mimetype === 'application/rtf') return '📄';
  
  // Text files
  if (mimetype === 'text/plain') return '📄';
  if (mimetype === 'text/csv') return '📊';
  if (mimetype === 'text/html') return '🌐';
  if (mimetype === 'text/css') return '🎨';
  if (mimetype === 'text/javascript' || mimetype === 'application/javascript') return '⚡';
  if (mimetype === 'application/json') return '📋';
  if (mimetype === 'application/xml' || mimetype === 'text/xml') return '📄';
  if (mimetype === 'application/x-yaml' || mimetype === 'text/yaml') return '📄';
  
  // Code files
  if (mimetype === 'text/x-python') return '🐍';
  if (mimetype === 'text/x-java-source') return '☕';
  if (mimetype === 'text/x-c++src') return '⚙️';
  if (mimetype === 'text/x-php') return '🐘';
  if (mimetype === 'application/sql' || mimetype === 'text/x-sql') return '🗄️';
  
  // Archives
  if (mimetype === 'application/zip') return '📦';
  if (mimetype === 'application/x-rar-compressed') return '📦';
  if (mimetype === 'application/x-7z-compressed') return '📦';
  if (mimetype === 'application/x-tar') return '📦';
  if (mimetype === 'application/gzip') return '📦';
  if (mimetype === 'application/x-bzip2') return '📦';
  
  // Media files
  if (mimetype?.startsWith('audio/')) return '🎵';
  if (mimetype?.startsWith('video/')) return '🎬';
  
  // Default
  return '📄';
}

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Check if file is an image
 * @param {string} mimetype - MIME type
 * @returns {boolean} - True if file is an image
 */
export function isImage(mimetype) {
  return mimetype?.startsWith('image/');
}

/**
 * Check if file is a video
 * @param {string} mimetype - MIME type
 * @returns {boolean} - True if file is a video
 */
export function isVideo(mimetype) {
  return mimetype?.startsWith('video/');
}

/**
 * Check if file is an audio file
 * @param {string} mimetype - MIME type
 * @returns {boolean} - True if file is an audio file
 */
export function isAudio(mimetype) {
  return mimetype?.startsWith('audio/');
}

/**
 * Check if file is a document
 * @param {string} mimetype - MIME type
 * @returns {boolean} - True if file is a document
 */
export function isDocument(mimetype) {
  return mimetype === 'application/pdf' || 
         mimetype?.includes('word') || 
         mimetype?.includes('excel') || 
         mimetype?.includes('powerpoint') ||
         mimetype === 'application/rtf' ||
         mimetype?.includes('opendocument');
}

/**
 * Check if file is a code file
 * @param {string} mimetype - MIME type
 * @returns {boolean} - True if file is a code file
 */
export function isCodeFile(mimetype) {
  return mimetype === 'text/javascript' || 
         mimetype === 'application/javascript' ||
         mimetype === 'text/x-python' ||
         mimetype === 'text/x-java-source' ||
         mimetype === 'text/x-c++src' ||
         mimetype === 'text/x-php' ||
         mimetype === 'application/sql' ||
         mimetype === 'text/x-sql' ||
         mimetype === 'text/css' ||
         mimetype === 'text/html';
}

/**
 * Check if file is an archive
 * @param {string} mimetype - MIME type
 * @returns {boolean} - True if file is an archive
 */
export function isArchive(mimetype) {
  return mimetype === 'application/zip' ||
         mimetype === 'application/x-rar-compressed' ||
         mimetype === 'application/x-7z-compressed' ||
         mimetype === 'application/x-tar' ||
         mimetype === 'application/gzip' ||
         mimetype === 'application/x-bzip2';
}

/**
 * Get file type category for UI display
 * @param {string} mimetype - MIME type
 * @returns {string} - File type category
 */
export function getFileTypeCategory(mimetype) {
  if (isImage(mimetype)) return 'image';
  if (isVideo(mimetype)) return 'video';
  if (isAudio(mimetype)) return 'audio';
  if (isDocument(mimetype)) return 'document';
  if (isCodeFile(mimetype)) return 'code';
  if (isArchive(mimetype)) return 'archive';
  return 'other';
} 