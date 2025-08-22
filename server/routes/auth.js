const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');
const AuthService = require('../services/AuthService');
const {
  passwordValidation,
  emailValidation,
  usernameValidation,
  authLimiter,
  strictAuthLimiter,
  sanitizeInput,
  securityHeaders,
  handleValidationErrors
} = require('../utils/validation');

const router = express.Router();

// Apply security middleware to all routes
router.use(securityHeaders);
router.use(sanitizeInput);

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', 
  authLimiter,
  [
    usernameValidation(),
    emailValidation(),
    passwordValidation(),
    body('bio')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Bio must be less than 500 characters'),
    handleValidationErrors
  ], 
  async (req, res) => {
    try {
      const { username, email, password, bio } = req.body;

      // Get device info for refresh token
      const deviceInfo = {
        userAgent: req.headers['user-agent'],
        ip: req.ip,
        deviceName: req.headers['x-device-name'] || 'Unknown Device'
      };

      // Register user using AuthService
      const result = await AuthService.register({
        username,
        email,
        password,
        bio
      }, deviceInfo);

      res.status(201).json({
        message: 'Registration successful',
        user: result.user,
        tokens: result.tokens,
        emailVerificationRequired: !result.user.emailVerified
      });

    } catch (error) {
      console.error('Registration error:', error);
      
      if (error.message.includes('already exists')) {
        return res.status(409).json({ 
          error: 'Registration failed',
          message: error.message 
        });
      }
      
      res.status(500).json({ error: 'Server error during registration' });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login',
  authLimiter,
  [
    emailValidation(),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { email, password } = req.body;

      // Get device info for refresh token
      const deviceInfo = {
        userAgent: req.headers['user-agent'],
        ip: req.ip,
        deviceName: req.headers['x-device-name'] || 'Unknown Device'
      };

      // Login user using AuthService
      const result = await AuthService.login(email, password, deviceInfo);

      res.json({
        message: 'Login successful',
        user: result.user,
        tokens: result.tokens
      });

    } catch (error) {
      console.error('Login error:', error);
      
      if (error.message.includes('locked')) {
        return res.status(423).json({ 
          error: 'Account locked',
          message: error.message 
        });
      }
      
      if (error.message.includes('Invalid credentials')) {
        return res.status(401).json({ 
          error: 'Authentication failed',
          message: 'Invalid email or password' 
        });
      }
      
      res.status(500).json({ error: 'Server error during login' });
    }
  }
);

// @route   GET /api/auth/user
// @desc    Get authenticated user data
// @access  Private
router.get('/user', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/auth/refresh
// @desc    Refresh access token using refresh token
// @access  Public
router.post('/refresh',
  [
    body('refreshToken')
      .notEmpty()
      .withMessage('Refresh token is required'),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { refreshToken } = req.body;

      // Refresh tokens using AuthService
      const result = await AuthService.refreshAccessToken(refreshToken);

      res.json({
        message: 'Token refreshed successfully',
        tokens: result
      });

    } catch (error) {
      console.error('Token refresh error:', error);
      
      if (error.message.includes('Invalid') || error.message.includes('expired')) {
        return res.status(401).json({ 
          error: 'Invalid refresh token',
          message: 'Please log in again' 
        });
      }
      
      res.status(500).json({ error: 'Server error during token refresh' });
    }
  }
);

// @route   POST /api/auth/logout
// @desc    Logout user (revoke refresh token)
// @access  Public
router.post('/logout',
  [
    body('refreshToken')
      .optional()
      .notEmpty()
      .withMessage('Invalid refresh token'),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { refreshToken } = req.body;

      await AuthService.logout(refreshToken);

      res.json({
        message: 'Logout successful'
      });

    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Server error during logout' });
    }
  }
);

// @route   POST /api/auth/logout-all
// @desc    Logout from all devices
// @access  Private
router.post('/logout-all', auth, async (req, res) => {
  try {
    await AuthService.logoutAllDevices(req.user.id);

    res.json({
      message: 'Logged out from all devices successfully'
    });

  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ error: 'Server error during logout' });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Initiate password reset
// @access  Public
router.post('/forgot-password',
  strictAuthLimiter,
  [
    emailValidation(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { email } = req.body;

      await AuthService.initiatePasswordReset(email);

      // Always return the same message for security
      res.json({
        message: 'If the email exists in our system, a password reset link has been sent'
      });

    } catch (error) {
      console.error('Password reset initiation error:', error);
      res.status(500).json({ error: 'Server error during password reset' });
    }
  }
);

// @route   POST /api/auth/reset-password
// @desc    Reset password using token
// @access  Public
router.post('/reset-password',
  strictAuthLimiter,
  [
    body('token')
      .notEmpty()
      .withMessage('Reset token is required'),
    passwordValidation(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { token, password } = req.body;

      await AuthService.resetPassword(token, password);

      res.json({
        message: 'Password reset successfully'
      });

    } catch (error) {
      console.error('Password reset error:', error);
      
      if (error.message.includes('Invalid') || error.message.includes('expired')) {
        return res.status(400).json({ 
          error: 'Invalid or expired reset token',
          message: 'Please request a new password reset' 
        });
      }
      
      res.status(500).json({ error: 'Server error during password reset' });
    }
  }
);

// @route   POST /api/auth/change-password
// @desc    Change password for authenticated user
// @access  Private
router.post('/change-password',
  auth,
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    passwordValidation(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { currentPassword, password } = req.body;

      await AuthService.changePassword(req.user.id, currentPassword, password);

      res.json({
        message: 'Password changed successfully'
      });

    } catch (error) {
      console.error('Password change error:', error);
      
      if (error.message.includes('incorrect')) {
        return res.status(400).json({ 
          error: 'Invalid current password',
          message: 'Current password is incorrect' 
        });
      }
      
      res.status(500).json({ error: 'Server error during password change' });
    }
  }
);

// @route   POST /api/auth/verify-email
// @desc    Verify email address
// @access  Public
router.post('/verify-email',
  [
    body('token')
      .notEmpty()
      .withMessage('Verification token is required'),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { token } = req.body;

      await AuthService.verifyEmail(token);

      res.json({
        message: 'Email verified successfully'
      });

    } catch (error) {
      console.error('Email verification error:', error);
      
      if (error.message.includes('Invalid')) {
        return res.status(400).json({ 
          error: 'Invalid verification token',
          message: 'The verification token is invalid or has expired' 
        });
      }
      
      res.status(500).json({ error: 'Server error during email verification' });
    }
  }
);

// @route   GET /api/auth/sessions
// @desc    Get user's active sessions
// @access  Private
router.get('/sessions', auth, async (req, res) => {
  try {
    const sessions = await AuthService.getUserSessions(req.user.id);

    res.json({
      sessions
    });

  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ error: 'Server error retrieving sessions' });
  }
});

// @route   DELETE /api/auth/sessions/:sessionId
// @desc    Revoke specific session
// @access  Private
router.delete('/sessions/:sessionId', 
  auth,
  [
    body('sessionId')
      .isMongoId()
      .withMessage('Invalid session ID'),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { sessionId } = req.params;

      await AuthService.revokeSession(req.user.id, sessionId);

      res.json({
        message: 'Session revoked successfully'
      });

    } catch (error) {
      console.error('Revoke session error:', error);
      
      if (error.message.includes('not found')) {
        return res.status(404).json({ 
          error: 'Session not found' 
        });
      }
      
      res.status(500).json({ error: 'Server error revoking session' });
    }
  }
);

module.exports = router;
