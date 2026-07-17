require("dotenv").config();

const express = require('express');
const dotenv = require('dotenv');
const pool = require('./config/pool');
const path = require('path');
const fs = require('fs');
const fsSync = require('fs');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { authenticateJWT } = require('./middlewares/authMiddleware');
const fileOrganization = require('./utils/fileOrganization');

// Load Sequelize associations
require('./models/associations');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Enhanced CORS middleware with dynamic IP support
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000', 
  'http://localhost:8080',
  process.env.FRONTEND_URL,
  process.env.FRONTEND_URL?.replace('http://', 'https://'),
  process.env.FRONTEND_URL?.replace('https://', 'http://')
].filter(Boolean); // Remove undefined values

// Add common local network patterns
const localNetworkPatterns = [
  /^http:\/\/192\.168\.\d+\.\d+:\d+$/,  // 192.168.x.x
  /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/,   // 10.x.x.x
  /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+:\d+$/, // 172.16-31.x.x
  /^http:\/\/127\.0\.0\.1:\d+$/,        // 127.0.0.1
  /^http:\/\/localhost:\d+$/            // localhost
];

app.use(cors({
  origin: function (origin, callback) {
    // Docker deployment: browser traffic is same-origin via the nginx proxy
    // and the backend port is not published, so relaxed CORS is safe there.
    if (process.env.CORS_ALLOW_ALL === 'true') return callback(null, true);

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Check exact matches first
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    }
    
    // Check local network patterns
    for (const pattern of localNetworkPatterns) {
      if (pattern.test(origin)) {
        return callback(null, true);
      }
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(cookieParser()); // <-- Add this line after express.json

// Health check endpoint (no auth required)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Port endpoint for frontend (no auth required)
app.get('/api/port', (req, res) => {
  try {
    const port = fs.readFileSync('port.txt', 'utf8');
    res.send(port);
  } catch (err) {
    res.status(404).send('Port not available');
  }
});

const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes); // <-- Move this to the top

// Verify PostgreSQL connection on startup using the shared pool
async function testDatabaseConnection() {
  try {
    await pool.query('SELECT 1');
    console.log('[App] PostgreSQL connection verified via pool');
  } catch (err) {
    console.error('[App] PostgreSQL connection failed:', err.message);
  }
}

// Initialize file organization system
async function initializeFileSystem() {
  try {
    await fileOrganization.initializeStructure();
    console.log('[App] File organization system initialized successfully');
    
    // Show storage stats on startup
    const stats = await fileOrganization.getStorageStats();
    if (stats) {
      console.log('[App] Storage stats:', {
        total: `${(stats.total / (1024 * 1024)).toFixed(2)} MB`,
        projects: stats.projects,
        avatars: `${(stats.avatars / (1024 * 1024)).toFixed(2)} MB`,
        temp: `${(stats.temp / (1024 * 1024)).toFixed(2)} MB`
      });
    }
  } catch (error) {
    console.error('[App] Error initializing file organization system:', error);
  }
}

testDatabaseConnection().then(() => initializeFileSystem());

const projectRoutes = require('./routes/projectRoutes');
const userRoutes = require('./routes/userRoutes');
const profileRoutes = require('./routes/profile');
const dashboardController = require('./controllers/dashboardController');
const taskRoutes = require('./routes/taskRoutes');
// Register taskRoutes before sectionRoutes to avoid route shadowing
app.use('/api', taskRoutes);
const taskSupportingRoutes = require('./routes/taskSupportingRoutes');
app.use('/api', taskSupportingRoutes);
const sectionRoutes = require('./routes/sectionRoutes');
app.use('/api/sections', sectionRoutes);
const membershipRoutes = require('./routes/membershipRoutes');
const auditRoutes = require('./routes/auditRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const chatRoutes = require('./routes/chatRoutes');
app.use('/api', chatRoutes);

app.use('/api/projects', projectRoutes);
app.use('/api/users', userRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api', membershipRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ─── Shared file finder helper ───────────────────────────────────────────────
function resolveUploadFilePath(filename) {
  const uploadsDir = path.join(__dirname, '../uploads');
  const projectsDir = path.join(uploadsDir, 'projects');

  const searchFile = (dir) => {
    try {
      for (const file of fsSync.readdirSync(dir)) {
        const fullPath = path.join(dir, file);
        if (fsSync.statSync(fullPath).isDirectory()) {
          const found = searchFile(fullPath);
          if (found) return found;
        } else if (file === filename) {
          return fullPath;
        }
      }
    } catch { /* ignore unreadable dirs */ }
    return null;
  };

  return searchFile(projectsDir) || path.join(uploadsDir, filename);
}

const { checkFileAccess } = require('./utils/fileAccess');

// Per-file access check for project files served from the static uploads dir.
// Avatars stay readable by any authenticated user; project files require
// membership in the owning project (see utils/fileAccess.js).
async function requireProjectFileAccess(req, res, next) {
  try {
    let decodedPath = req.path;
    let prev = '';
    while (decodedPath !== prev) {
      prev = decodedPath;
      decodedPath = decodeURIComponent(decodedPath);
    }
    const filename = path.basename(decodedPath);
    const access = await checkFileAccess(req.user, filename);
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
    }
    next();
  } catch (err) {
    console.error('[App] File access check error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// Avatars are loaded via <img> tags, which cannot send the JWT header —
// serve them publicly. Everything else under /uploads stays authenticated,
// and project files are additionally membership-checked.
app.use('/uploads/avatars', express.static(path.join(__dirname, '../uploads/avatars')));
app.use('/uploads/projects', authenticateJWT, requireProjectFileAccess);
app.use('/uploads',
  authenticateJWT,
  express.static(path.join(__dirname, '../uploads'))
);

// Avatar endpoint
app.get('/api/avatar/:filename', authenticateJWT, (req, res) => {
  // basename() blocks encoded path traversal in the filename param
  const avatarPath = path.join(__dirname, '../uploads/avatars', path.basename(req.params.filename));

  if (!fsSync.existsSync(avatarPath)) {
    const defaultPath = path.join(__dirname, '../uploads/avatars/default-avatar.svg');
    if (fsSync.existsSync(defaultPath)) {
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.sendFile(defaultPath);
    }
    return res.status(404).json({ message: 'Avatar not found' });
  }

  const ext = path.extname(req.params.filename).toLowerCase();
  const contentTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  res.setHeader('Content-Type', contentTypes[ext] || 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  fsSync.createReadStream(avatarPath).pipe(res);
});

// Direct file download endpoint
app.get('/api/file/:filename', authenticateJWT, async (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = resolveUploadFilePath(filename);

  if (!fsSync.existsSync(filePath)) {
    return res.status(404).json({ message: 'File not found', filename });
  }

  // Only members of the owning project (or the uploader) may download
  const access = await checkFileAccess(req.user, filename);
  if (!access.allowed) {
    return res.status(access.status).json({ message: access.message });
  }

  const stats = fsSync.statSync(filePath);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', stats.size);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const stream = fsSync.createReadStream(filePath);
  stream.on('error', (err) => {
    if (!res.headersSent) res.status(500).json({ message: 'Error reading file' });
  });
  stream.pipe(res);
});

// File existence check endpoint
app.get('/api/file/:filename/check', authenticateJWT, async (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = resolveUploadFilePath(filename);

  if (!fsSync.existsSync(filePath)) {
    return res.status(404).json({ exists: false, filename, message: 'File not found' });
  }

  const access = await checkFileAccess(req.user, filename);
  if (!access.allowed) {
    return res.status(access.status).json({ exists: false, filename, message: access.message });
  }

  const stats = fsSync.statSync(filePath);
  res.json({ exists: true, filename, size: stats.size, message: 'File exists and is accessible' });
});

// Remove frontend debug log endpoint
// app.post('/api/log-frontend', authenticateJWT, (req, res) => {
//   console.log('[FRONTEND LOG]', req.body.message, req.body.data, req.body.timestamp);
//   res.status(204).end();
// });

// Remove catch-all debug log for unmatched requests
// app.use((req, res, next) => {
//   console.log('[DEBUG] Unmatched request:', req.method, req.originalUrl);
//   next();
// });

module.exports = app;
