import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  LinearProgress,
  Paper,
  Chip,
  Tooltip,
  Fade,
  Zoom
} from '@mui/material';
import {
  Close as CloseIcon,
  Image as ImageIcon,
  Description as DocumentIcon,
  PictureAsPdf as PdfIcon,
  Archive as ArchiveIcon,
  TableChart as SpreadsheetIcon,
  Slideshow as PresentationIcon,
  TextFields as TextIcon,
  CloudUpload as UploadIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

// File type mapping for better icons
const FILE_TYPE_ICONS = {
  // Images
  'image/jpeg': ImageIcon,
  'image/png': ImageIcon,
  'image/gif': ImageIcon,
  'image/webp': ImageIcon,
  'image/svg+xml': ImageIcon,
  
  // Documents
  'application/pdf': PdfIcon,
  'application/msword': DocumentIcon,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': DocumentIcon,
  'text/plain': TextIcon,
  'text/csv': TextIcon,
  
  // Spreadsheets
  'application/vnd.ms-excel': SpreadsheetIcon,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': SpreadsheetIcon,
  
  // Presentations
  'application/vnd.ms-powerpoint': PresentationIcon,
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': PresentationIcon,
  
  // Archives
  'application/zip': ArchiveIcon,
  'application/x-rar-compressed': ArchiveIcon,
  'application/x-7z-compressed': ArchiveIcon,
};

// File size formatter
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Get file icon component
const getFileIconComponent = (mimeType) => {
  return FILE_TYPE_ICONS[mimeType] || DocumentIcon;
};

// Generate thumbnail for images
const generateImageThumbnail = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set thumbnail size
        const maxSize = 120;
        let { width, height } = img;
        
        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Draw image with rounded corners
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, 0, width, height, 8);
        ctx.clip();
        ctx.drawImage(img, 0, 0, width, height);
        ctx.restore();
        
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

export default function FileUploadPreview({ 
  file, 
  onRemove, 
  uploading = false, 
  progress = 0, 
  error = null,
  onRetry = null 
}) {
  const { i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const [thumbnail, setThumbnail] = useState(null);
  const [isImage, setIsImage] = useState(false);

  useEffect(() => {
    if (file && file.type.startsWith('image/')) {
      setIsImage(true);
      generateImageThumbnail(file).then(setThumbnail);
    } else {
      setIsImage(false);
      setThumbnail(null);
    }
  }, [file]);

  if (!file) return null;

  const FileIcon = getFileIconComponent(file.type);
  const fileSize = formatFileSize(file.size);

  const getStatusColor = () => {
    if (error) return 'error';
    if (uploading) return 'primary';
    if (progress === 100) return 'success';
    return 'default';
  };

  const getStatusIcon = () => {
    if (error) return <ErrorIcon color="error" />;
    if (uploading) return <UploadIcon color="primary" />;
    if (progress === 100) return <SuccessIcon color="success" />;
    return <FileIcon />;
  };

  return (
    <Fade in={true}>
      <Paper
        elevation={2}
        sx={{
          mt: 1,
          p: 2,
          backgroundColor: 'background.paper',
          border: 1,
          borderColor: error ? 'error.main' : 'divider',
          borderRadius: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Progress overlay for images */}
        {isImage && uploading && (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
            }}
          >
            <Box sx={{ textAlign: 'center', color: 'white' }}>
              <Typography variant="h6">{progress}%</Typography>
              <Typography variant="caption">{isFa ? 'در حال آپلود...' : 'Uploading...'}</Typography>
            </Box>
          </Box>
        )}

        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
          {/* Thumbnail/Icon */}
          <Box sx={{ position: 'relative' }}>
            {isImage && thumbnail ? (
              <Box
                component="img"
                src={thumbnail}
                alt={file.name}
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: 1,
                  objectFit: 'cover',
                  border: 1,
                  borderColor: 'divider',
                }}
              />
            ) : (
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: 1,
                  backgroundColor: 'action.hover',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 1,
                  borderColor: 'divider',
                }}
              >
                <FileIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
              </Box>
            )}
            
            {/* Status indicator */}
            <Box
              sx={{
                position: 'absolute',
                top: -4,
                right: -4,
                backgroundColor: 'background.paper',
                borderRadius: '50%',
                p: 0.5,
                boxShadow: 1,
              }}
            >
              {getStatusIcon()}
            </Box>
          </Box>

          {/* File info */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 500,
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {file.name}
              </Typography>
              
              <Tooltip title={isFa ? 'حذف فایل' : 'Remove file'}>
                <IconButton
                  size="small"
                  onClick={onRemove}
                  disabled={uploading}
                  sx={{ flexShrink: 0 }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Chip
                label={file.type || 'Unknown'}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
              <Typography variant="caption" color="text.secondary">
                {fileSize}
              </Typography>
            </Box>

            {/* Progress bar */}
            {uploading && (
              <Box sx={{ width: '100%' }}>
                <LinearProgress
                  variant="determinate"
                  value={progress}
                  sx={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: 'action.hover',
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 3,
                    },
                  }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  {progress}% {isFa ? 'تکمیل شده' : 'complete'}
                </Typography>
              </Box>
            )}

            {/* Error message */}
            {error && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" color="error" sx={{ display: 'block', mb: 1 }}>
                  {error}
                </Typography>
                {onRetry && (
                  <Tooltip title={isFa ? 'تلاش مجدد' : 'Retry'}>
                    <IconButton
                      size="small"
                      onClick={onRetry}
                      color="primary"
                      variant="outlined"
                    >
                      <UploadIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            )}

            {/* Success message */}
            {!uploading && !error && progress === 100 && (
              <Typography variant="caption" color="success.main" sx={{ display: 'block' }}>
                {isFa ? 'فایل با موفقیت آماده شد' : 'File is ready'}
              </Typography>
            )}
          </Box>
        </Box>
      </Paper>
    </Fade>
  );
} 