const crypto = require('crypto');

/**
 * CSRF Protection Middleware
 * Implements double-submit cookie pattern for stateless CSRF protection
 */
class CSRFProtection {
  constructor(options = {}) {
    this.tokenName = options.tokenName || 'csrfToken';
    this.cookieName = options.cookieName || '_csrf';
    this.headerName = options.headerName || 'x-csrf-token';
    this.ignoredMethods = options.ignoredMethods || ['GET', 'HEAD', 'OPTIONS'];
    this.maxAge = options.maxAge || 60 * 60 * 1000; // 1 hour
    this.secure = options.secure !== false; // Default to true
    this.sameSite = options.sameSite || 'Strict';
  }

  /**
   * Generate CSRF token
   */
  generateToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Generate token with timestamp
   */
  generateTimestampedToken() {
    const timestamp = Date.now();
    const token = this.generateToken();
    const payload = `${timestamp}.${token}`;
    
    // Create HMAC for integrity
    const secret = process.env.CSRF_SECRET || process.env.JWT_SECRET || 'default-csrf-secret';
    const signature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    
    return `${payload}.${signature}`;
  }

  /**
   * Verify timestamped token
   */
  verifyTimestampedToken(token) {
    if (!token || typeof token !== 'string') {
      return false;
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return false;
    }

    const [timestamp, tokenValue, signature] = parts;
    const payload = `${timestamp}.${tokenValue}`;
    
    // Verify signature
    const secret = process.env.CSRF_SECRET || process.env.JWT_SECRET || 'default-csrf-secret';
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    
    if (signature !== expectedSignature) {
      return false;
    }

    // Check if token has expired
    const tokenTimestamp = parseInt(timestamp, 10);
    const now = Date.now();
    
    if (now - tokenTimestamp > this.maxAge) {
      return false;
    }

    return true;
  }

  /**
   * Get CSRF middleware
   */
  middleware() {
    return (req, res, next) => {
      // Skip CSRF protection for ignored methods
      if (this.ignoredMethods.includes(req.method)) {
        return next();
      }

      // Skip for API endpoints that use JWT authentication
      if (req.path.startsWith('/api/') && req.headers.authorization) {
        return next();
      }

      // Get tokens from different sources
      const cookieToken = req.cookies?.[this.cookieName];
      const headerToken = req.headers[this.headerName];
      const bodyToken = req.body?._csrf;
      const queryToken = req.query?._csrf;

      // Select token source (priority: header > body > query)
      const clientToken = headerToken || bodyToken || queryToken;

      // For state-changing requests, validate CSRF token
      if (!clientToken) {
        return res.status(403).json({
          error: 'CSRF token missing',
          message: 'CSRF token is required for this request',
          code: 'CSRF_MISSING'
        });
      }

      // Verify token
      if (!this.verifyTimestampedToken(clientToken)) {
        return res.status(403).json({
          error: 'Invalid CSRF token',
          message: 'CSRF token is invalid or expired',
          code: 'CSRF_INVALID'
        });
      }

      // Additional validation: compare with cookie token if using double-submit pattern
      if (cookieToken && cookieToken !== clientToken) {
        return res.status(403).json({
          error: 'CSRF token mismatch',
          message: 'CSRF tokens do not match',
          code: 'CSRF_MISMATCH'
        });
      }

      next();
    };
  }

  /**
   * Generate and set CSRF token
   */
  generateMiddleware() {
    return (req, res, next) => {
      // Generate new token
      const token = this.generateTimestampedToken();

      // Set cookie
      res.cookie(this.cookieName, token, {
        httpOnly: false, // Allow client-side access for reading
        secure: this.secure && req.secure,
        sameSite: this.sameSite,
        maxAge: this.maxAge
      });

      // Make token available to templates/responses
      req.csrfToken = () => token;
      res.locals.csrfToken = token;

      next();
    };
  }

  /**
   * Get token endpoint
   */
  tokenEndpoint() {
    return (req, res) => {
      const token = this.generateTimestampedToken();

      // Set cookie
      res.cookie(this.cookieName, token, {
        httpOnly: false,
        secure: this.secure && req.secure,
        sameSite: this.sameSite,
        maxAge: this.maxAge
      });

      res.json({
        csrfToken: token,
        expires: new Date(Date.now() + this.maxAge).toISOString()
      });
    };
  }

  /**
   * Error handler for CSRF errors
   */
  errorHandler() {
    return (error, req, res, next) => {
      if (error.code && error.code.startsWith('CSRF_')) {
        return res.status(403).json({
          error: 'CSRF Protection',
          message: error.message,
          code: error.code
        });
      }
      next(error);
    };
  }
}

// Create default instance
const defaultCSRF = new CSRFProtection({
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'Strict'
});

module.exports = {
  CSRFProtection,
  csrf: defaultCSRF,
  csrfMiddleware: defaultCSRF.middleware(),
  csrfGenerate: defaultCSRF.generateMiddleware(),
  csrfToken: defaultCSRF.tokenEndpoint(),
  csrfErrorHandler: defaultCSRF.errorHandler()
};