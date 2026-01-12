const jsobfus = require('javascript-obfuscator');
const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage });

const parseForm = (req) => {
  return new Promise((resolve, reject) => {
    upload.single('file')(req, {}, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await parseForm(req);
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileExtension = req.file.originalname.split('.').pop().toLowerCase();
    if (!['js', 'mjs', 'cjs'].includes(fileExtension)) {
      return res.status(400).json({ error: 'Only JavaScript files (.js, .mjs, .cjs) are allowed' });
    }

    const level = req.body.level || 'easy';
    const code = req.file.buffer.toString('utf8');

    const levels = {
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

    const config = levels[level] || levels.easy;
    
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
      error: 'Failed to process file',
      details: error.message
    });
  }
};