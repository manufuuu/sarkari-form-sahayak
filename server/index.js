require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware - allow local dev + Firebase Hosting + any Render subdomain
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://ai-document-filler-e16aa.web.app',
  'https://ai-document-filler-e16aa.firebaseapp.com',
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : [])
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Routes
app.use('/api/upload', require('./routes/upload'));
app.use('/api/analyze', require('./routes/analyze'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/users', require('./routes/users'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', message: 'Sarkari Form Sahayak server chal raha hai!' }));

// Debug Status endpoint
app.get('/api/debug/status', (req, res) => {
  let dbStatus = 'connected';
  let storageStatus = 'ok';
  let dbError = null;
  let storageError = null;
  
  try {
    const db = require('./services/db');
    db.getUser('dummy_uid');
  } catch (err) {
    dbStatus = 'error';
    dbError = err.message;
  }
  
  try {
    const uploadsPath = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadsPath)) {
      fs.mkdirSync(uploadsPath, { recursive: true });
    }
    const testFile = path.join(uploadsPath, '.write-test-' + Date.now());
    fs.writeFileSync(testFile, 'test');
    fs.unlinkSync(testFile);
  } catch (err) {
    storageStatus = 'error';
    storageError = err.message;
  }
  
  res.json({
    db: dbStatus,
    storage: storageStatus,
    dbError,
    storageError
  });
});

const { onRequest } = require('firebase-functions/v2/https');

// Export Express app as a Cloud Function for Firebase
exports.api = onRequest({
  timeoutSeconds: 300, // 5 minutes timeout for OCR + AI processing
  memory: '1GiB',      // 1GB Memory limit for Tesseract WebAssembly engine
  cors: true           // Enable cross-origin resource sharing
}, app);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🏛️  Sarkari Form Sahayak server running on port ${PORT}`);
    console.log(`   Health check: http://localhost:${PORT}/api/health\n`);
  });
}
