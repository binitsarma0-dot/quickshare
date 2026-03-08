const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const { initDb, insertFile, getFileById, getAllFiles } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Multer config — store with unique names
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const fileId = uuidv4();
    const ext = path.extname(file.originalname);
    const storedName = `${fileId}${ext}`;
    req.fileId = fileId;
    req.storedName = storedName;
    cb(null, storedName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 } // 500 MB
});

// ─── ROUTES ─────────────────────────────────────────────

// Upload a file
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileId = req.fileId;
    const storedName = req.storedName;

    // Save metadata
    insertFile({
      id: fileId,
      originalName: req.file.originalname,
      storedName,
      size: req.file.size,
      mimeType: req.file.mimetype
    });

    // Generate QR code pointing to the download page
    const downloadPageUrl = `${BASE_URL}/download.html?id=${fileId}`;
    const qrCodeDataUrl = await QRCode.toDataURL(downloadPageUrl, {
      width: 400,
      margin: 2,
      color: { dark: '#ffffff', light: '#00000000' }
    });

    res.json({
      id: fileId,
      filename: req.file.originalname,
      size: req.file.size,
      downloadUrl: downloadPageUrl,
      qrCodeDataUrl
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get file info (metadata only)
app.get('/api/file/:id', (req, res) => {
  const file = getFileById(req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });

  res.json({
    id: file.id,
    filename: file.originalName,
    size: file.size,
    mimeType: file.mimeType,
    createdAt: file.createdAt
  });
});

// Download the actual file
app.get('/api/download/:id', (req, res) => {
  const file = getFileById(req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });

  const filePath = path.join(UPLOADS_DIR, file.storedName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found on disk' });
  }

  res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
  res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
  res.setHeader('Content-Length', file.size);

  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
});

// List all files (admin)
app.get('/api/files', (req, res) => {
  res.json(getAllFiles());
});

// ─── START ──────────────────────────────────────────────

async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`\n  ⚡ QuickShare is running at ${BASE_URL}\n`);
  });
}

start();
