const { body, param, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Enhanced password validation
const passwordValidation = () => {
  return body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character');
};

// Enhanced email validation
const emailValidation = () => {
  return body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage('Email address is too long');
};

// Username validation
const usernameValidation = () => {
  return body('username')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Username can only contain letters, numbers, underscores, and hyphens')
    .custom(async (value) => {
      // Check for reserved usernames
      const reserved = [
        'admin', 'administrator', 'root', 'api', 'www', 'mail', 'ftp',
        'help', 'support', 'test', 'guest', 'null', 'undefined'
      ];
      if (reserved.includes(value.toLowerCase())) {
        throw new Error('Username is reserved');
      }
      return true;
    });
};

// MongoDB ObjectId validation
const objectIdValidation = (field = 'id') => {
  return param(field)
    .isMongoId()
    .withMessage(`Invalid ${field} format`);
};

// File validation
const fileValidation = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp']
};

// Character data validation
const characterValidation = {
  name: () => body('name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Character name must be between 1 and 50 characters')
    .matches(/^[a-zA-Z0-9\s\-']+$/)
    .withMessage('Character name contains invalid characters'),
    
  level: () => body('appearance.level')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Level must be between 1 and 1000'),
    
  stats: () => body('stats.primary.*')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Stats must be between 0 and 100')
};

// Pagination validation
const paginationValidation = () => [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'updatedAt', 'name', 'level', 'rating'])
    .withMessage('Invalid sort field'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

// Search validation
const searchValidation = () => [
  query('q')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters')
    .matches(/^[a-zA-Z0-9\s\-']+$/)
    .withMessage('Search query contains invalid characters')
];

// Rate limiting configurations
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    error: 'Too many authentication attempts',
    retryAfter: 15 * 60 // 15 minutes in seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for certain IPs in development
    if (process.env.NODE_ENV === 'development') {
      const trustedIPs = ['127.0.0.1', '::1', 'localhost'];
      return trustedIPs.includes(req.ip);
    }
    return false;
  }
});

const strictAuthLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 attempts per hour for sensitive operations
  message: {
    error: 'Too many attempts for this operation',
    retryAfter: 60 * 60 // 1 hour in seconds
  }
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: {
    error: 'Too many requests',
    retryAfter: 15 * 60
  }
});

// Input sanitization
const sanitizeInput = (req, res, next) => {
  const sanitizeValue = (value) => {
    if (typeof value === 'string') {
      // Remove potential XSS payloads
      return value
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '')
        .trim();
    }
    return value;
  };

  const sanitizeObject = (obj) => {
    if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(key => {
        if (typeof obj[key] === 'object') {
          sanitizeObject(obj[key]);
        } else {
          obj[key] = sanitizeValue(obj[key]);
        }
      });
    }
  };

  sanitizeObject(req.body);
  sanitizeObject(req.query);
  sanitizeObject(req.params);

  next();
};

// CSRF protection middleware
const csrfProtection = (req, res, next) => {
  // Skip CSRF for GET requests and API endpoints with proper authentication
  if (req.method === 'GET' || req.path.startsWith('/api/')) {
    return next();
  }

  const token = req.headers['x-csrf-token'] || req.body._csrf;
  const sessionToken = req.session?.csrfToken;

  if (!token || !sessionToken || token !== sessionToken) {
    return res.status(403).json({
      error: 'Invalid CSRF token',
      code: 'CSRF_INVALID'
    });
  }

  next();
};

// Generate CSRF token
const generateCSRFToken = () => {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
};

// Validation result handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(error => ({
        field: error.path || error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Security headers middleware
const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  if (req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  next();
};

// File upload validation
const validateFileUpload = (allowedTypes = fileValidation.allowedTypes, maxSize = fileValidation.maxSize) => {
  return (req, res, next) => {
    if (!req.file) {
      return next();
    }

    // Check file size
    if (req.file.size > maxSize) {
      return res.status(400).json({
        error: 'File too large',
        maxSize: maxSize,
        receivedSize: req.file.size
      });
    }

    // Check file type
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        error: 'Invalid file type',
        allowedTypes: allowedTypes,
        receivedType: req.file.mimetype
      });
    }

    // Check file extension
    const path = require('path');
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (!fileValidation.allowedExtensions.includes(ext)) {
      return res.status(400).json({
        error: 'Invalid file extension',
        allowedExtensions: fileValidation.allowedExtensions,
        receivedExtension: ext
      });
    }

    next();
  };
};

module.exports = {
  // Validation functions
  passwordValidation,
  emailValidation,
  usernameValidation,
  objectIdValidation,
  characterValidation,
  paginationValidation,
  searchValidation,
  
  // Rate limiting
  authLimiter,
  strictAuthLimiter,
  generalLimiter,
  
  // Security middleware
  sanitizeInput,
  csrfProtection,
  generateCSRFToken,
  securityHeaders,
  validateFileUpload,
  
  // Utilities
  handleValidationErrors,
  fileValidation
};