const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jsobfus = require('javascript-obfuscator');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = ['.js', '.mjs', '.cjs'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only JavaScript files (.js, .mjs, .cjs) are allowed'));
    }
  }
});

// Obfuscation levels configuration
const obfuscationLevels = {
  easy: {
    compact: true,
    controlFlowFlattening: false,
    controlFlowFlatteningThreshold: 0,
    numbersToExpressions: false,
    simplify: true,
    stringArrayShuffle: false,
    splitStrings: false,
    stringArrayThreshold: 0.75,
    sourceMap: false,
    debugProtection: false,
    debugProtectionInterval: 0,
    disableConsoleOutput: false
  },
  normal: {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.75,
    numbersToExpressions: true,
    simplify: true,
    stringArrayShuffle: true,
    splitStrings: true,
    stringArrayThreshold: 0.75,
    sourceMap: false,
    debugProtection: false,
    debugProtectionInterval: 0,
    disableConsoleOutput: false
  },
  hard: {
    compact: false,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 1,
    numbersToExpressions: true,
    simplify: true,
    stringArrayShuffle: true,
    splitStrings: true,
    stringArrayThreshold: 1,
    sourceMap: false,
    debugProtection: true,
    debugProtectionInterval: 4000,
    disableConsoleOutput: true
  }
};

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoint for text obfuscation
app.post('/api/obfuscate', (req, res) => {
  try {
    const { code, level = 'easy' } = req.body;

    if (!code) {
      return res.status(400).json({ 
        status: 400, 
        error: 'No code provided' 
      });
    }

    const config = obfuscationLevels[level] || obfuscationLevels.easy;
    
    const obfuscationResult = jsobfus.obfuscate(code, config);
    
    const result = {
      status: 200,
      author: 'zyn',
      level: level,
      timestamp: new Date().toISOString(),
      originalSize: Buffer.byteLength(code),
      obfuscatedSize: Buffer.byteLength(obfuscationResult.getObfuscatedCode()),
      result: obfuscationResult.getObfuscatedCode()
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Obfuscation error:', error);
    return res.status(500).json({
      status: 500,
      error: 'Failed to obfuscate code',
      details: error.message
    });
  }
});

// API endpoint for file upload obfuscation
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        status: 400, 
        error: 'No file uploaded' 
      });
    }

    const level = req.body.level || 'easy';
    const code = req.file.buffer.toString('utf8');
    const config = obfuscationLevels[level] || obfuscationLevels.easy;
    
    const obfuscationResult = jsobfus.obfuscate(code, config);
    
    const result = {
      status: 200,
      author: 'zyn',
      filename: req.file.originalname,
      level: level,
      timestamp: new Date().toISOString(),
      originalSize: Buffer.byteLength(code),
      obfuscatedSize: Buffer.byteLength(obfuscationResult.getObfuscatedCode()),
      result: obfuscationResult.getObfuscatedCode()
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({
      status: 500,
      error: 'Failed to process file',
      details: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    status: 500,
    error: 'Something went wrong!',
    details: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`JavaScript Obfuscator running on port ${PORT}`);
  console.log(`Visit: http://localhost:${PORT}`);
});