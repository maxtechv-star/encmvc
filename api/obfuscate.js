const jsobfus = require('javascript-obfuscator');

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
    const { code, level = 'easy' } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'No code provided' });
    }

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
      error: 'Failed to obfuscate code',
      details: error.message
    });
  }
};