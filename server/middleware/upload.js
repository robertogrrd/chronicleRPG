const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { validateFileUpload } = require('../utils/validation');

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadDir = 'uploads/';
    
    // Organize by file type
    if (file.fieldname === 'avatar') {
      uploadDir += 'avatars/';
    } else if (file.fieldname === 'characterImage') {
      uploadDir += 'characters/';
    } else if (file.fieldname === 'modFile') {
      uploadDir += 'mods/';
    } else {
      uploadDir += 'misc/';
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate secure filename
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext);
    
    // Sanitize filename
    const sanitizedBaseName = baseName
      .replace(/[^a-zA-Z0-9\-_]/g, '')
      .substring(0, 50);
    
    const filename = `${sanitizedBaseName}-${uniqueSuffix}${ext}`;
    cb(null, filename);
  }
});

// File filter for different types
const createFileFilter = (allowedTypes, allowedExtensions) => {
  return (req, file, cb) => {
    // Check mimetype
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error('Invalid file type');
      error.code = 'INVALID_FILE_TYPE';
      return cb(error, false);
    }
    
    // Check extension
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      const error = new Error('Invalid file extension');
      error.code = 'INVALID_FILE_EXTENSION';
      return cb(error, false);
    }
    
    cb(null, true);
  };
};

// Image file filter
const imageFileFilter = createFileFilter(
  ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ['.jpg', '.jpeg', '.png', '.gif', '.webp']
);

// Mod file filter
const modFileFilter = createFileFilter(
  ['application/zip', 'application/x-zip-compressed', 'application/x-rar-compressed'],
  ['.zip', '.rar', '.7z']
);

// General file filter
const generalFileFilter = createFileFilter(
  [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/json'
  ],
  ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.txt', '.json']
);

// Avatar upload configuration
const avatarUpload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1
  }
});

// Character image upload configuration
const characterImageUpload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 5 // Multiple images allowed
  }
});

// Mod file upload configuration
const modFileUpload = multer({
  storage,
  fileFilter: modFileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB for mod files
    files: 1
  }
});

// General file upload configuration
const generalFileUpload = multer({
  storage,
  fileFilter: generalFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
    files: 10
  }
});

// Upload error handler middleware
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(400).json({
          error: 'File too large',
          message: 'File size exceeds the maximum allowed limit'
        });
      case 'LIMIT_FILE_COUNT':
        return res.status(400).json({
          error: 'Too many files',
          message: 'Number of files exceeds the maximum allowed limit'
        });
      case 'LIMIT_UNEXPECTED_FILE':
        return res.status(400).json({
          error: 'Unexpected file field',
          message: 'Unexpected file field in the request'
        });
      default:
        return res.status(400).json({
          error: 'Upload error',
          message: error.message
        });
    }
  }
  
  if (error.code === 'INVALID_FILE_TYPE' || error.code === 'INVALID_FILE_EXTENSION') {
    return res.status(400).json({
      error: 'Invalid file',
      message: error.message
    });
  }
  
  next(error);
};

// Virus scanning simulation (in production, use actual antivirus)
const virusScan = async (req, res, next) => {
  if (!req.file && !req.files) {
    return next();
  }
  
  // Simulate virus scan delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // In production, implement actual virus scanning here
  // For now, just check file signature for basic validation
  const files = req.files || [req.file];
  
  for (const file of files) {
    if (!file) continue;
    
    // Basic file signature validation
    const fs = require('fs');
    try {
      const buffer = fs.readFileSync(file.path, { start: 0, end: 10 });
      
      // Check for potentially malicious signatures
      const signature = buffer.toString('hex');
      const maliciousSignatures = [
        '4d5a', // PE executable
        '7f454c46', // ELF executable
        'd0cf11e0a1b11ae1' // Microsoft Office (could contain macros)
      ];
      
      for (const malSig of maliciousSignatures) {
        if (signature.toLowerCase().startsWith(malSig)) {
          // Remove the file
          fs.unlinkSync(file.path);
          return res.status(400).json({
            error: 'Suspicious file detected',
            message: 'File appears to contain potentially harmful content'
          });
        }
      }
    } catch (error) {
      console.error('Virus scan error:', error);
      // On scan error, remove file as a precaution
      try {
        fs.unlinkSync(file.path);
      } catch (unlinkError) {
        console.error('Error removing suspicious file:', unlinkError);
      }
      return res.status(500).json({
        error: 'File scan failed',
        message: 'Unable to verify file safety'
      });
    }
  }
  
  next();
};

// Clean up uploaded files on error
const cleanupOnError = (req, res, next) => {
  const originalSend = res.send;
  const originalJson = res.json;
  
  const cleanup = () => {
    if (res.statusCode >= 400) {
      const files = req.files || [req.file];
      const fs = require('fs');
      
      files.forEach(file => {
        if (file && file.path) {
          try {
            fs.unlinkSync(file.path);
          } catch (error) {
            console.error('Error cleaning up file:', error);
          }
        }
      });
    }
  };
  
  res.send = function(...args) {
    cleanup();
    return originalSend.apply(this, args);
  };
  
  res.json = function(...args) {
    cleanup();
    return originalJson.apply(this, args);
  };
  
  next();
};

module.exports = {
  avatarUpload,
  characterImageUpload,
  modFileUpload,
  generalFileUpload,
  handleUploadError,
  virusScan,
  cleanupOnError
};