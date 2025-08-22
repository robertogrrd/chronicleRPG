const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

class AuthService {
  constructor() {
    this.accessTokenExpiry = '15m'; // 15 minutes
    this.refreshTokenExpiry = 30 * 24 * 60 * 60 * 1000; // 30 days
  }

  /**
   * Generate access token
   * @param {Object} user - User object
   * @returns {string} JWT access token
   */
  generateAccessToken(user) {
    const payload = {
      user: {
        id: user._id || user.id,
        email: user.email,
        username: user.username,
        emailVerified: user.security?.emailVerified || false
      },
      type: 'access',
      iat: Math.floor(Date.now() / 1000)
    };

    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: this.accessTokenExpiry,
      issuer: 'chronicle-rpg',
      audience: 'chronicle-rpg-client'
    });
  }

  /**
   * Generate refresh token
   * @param {Object} user - User object
   * @param {Object} deviceInfo - Device information
   * @returns {string} Refresh token
   */
  generateRefreshToken(user, deviceInfo = {}) {
    return user.generateRefreshToken(deviceInfo);
  }

  /**
   * Generate token pair
   * @param {Object} user - User object
   * @param {Object} deviceInfo - Device information
   * @returns {Object} Access and refresh tokens
   */
  generateTokenPair(user, deviceInfo = {}) {
    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user, deviceInfo);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenExpiry,
      tokenType: 'Bearer'
    };
  }

  /**
   * Verify access token
   * @param {string} token - JWT token
   * @returns {Object} Decoded token payload
   */
  verifyAccessToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET, {
        issuer: 'chronicle-rpg',
        audience: 'chronicle-rpg-client'
      });
    } catch (error) {
      throw new Error(`Invalid access token: ${error.message}`);
    }
  }

  /**
   * Refresh access token
   * @param {string} refreshToken - Refresh token
   * @returns {Object} New token pair
   */
  async refreshAccessToken(refreshToken) {
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    // Find user with this refresh token
    const user = await User.findOne({
      'security.refreshTokens.token': refreshToken,
      'security.refreshTokens.isActive': true,
      'security.refreshTokens.expiresAt': { $gt: new Date() }
    });

    if (!user) {
      throw new Error('Invalid or expired refresh token');
    }

    // Validate the refresh token
    if (!user.validateRefreshToken(refreshToken)) {
      throw new Error('Invalid refresh token');
    }

    // Generate new token pair
    const tokenPair = this.generateTokenPair(user);

    // Optionally revoke the old refresh token and generate a new one (token rotation)
    user.revokeRefreshToken(refreshToken);
    const newRefreshToken = user.generateRefreshToken();
    await user.save();

    return {
      ...tokenPair,
      refreshToken: newRefreshToken
    };
  }

  /**
   * Login user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {Object} deviceInfo - Device information
   * @returns {Object} User data and tokens
   */
  async login(email, password, deviceInfo = {}) {
    // Find user by email
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check if account is locked
    if (user.isLocked) {
      const lockTime = Math.ceil((user.security.lockUntil - Date.now()) / 1000 / 60);
      throw new Error(`Account is locked. Try again in ${lockTime} minutes.`);
    }

    // Verify password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      // Increment login attempts
      await user.incLoginAttempts();
      throw new Error('Invalid credentials');
    }

    // Reset login attempts on successful login
    if (user.security.loginAttempts > 0) {
      await user.resetLoginAttempts();
    }

    // Update last active
    user.stats.lastActive = new Date();

    // Generate tokens
    const tokens = this.generateTokenPair(user, deviceInfo);
    await user.save();

    return {
      user: this.getUserSafeData(user),
      tokens
    };
  }

  /**
   * Register new user
   * @param {Object} userData - User registration data
   * @param {Object} deviceInfo - Device information
   * @returns {Object} User data and tokens
   */
  async register(userData, deviceInfo = {}) {
    const { username, email, password } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      const field = existingUser.email === email ? 'email' : 'username';
      throw new Error(`User with this ${field} already exists`);
    }

    // Create new user
    const user = new User({
      username,
      email,
      password,
      security: {
        emailVerified: false,
        refreshTokens: []
      }
    });

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();

    // Save user
    await user.save();

    // Generate tokens
    const tokens = this.generateTokenPair(user, deviceInfo);
    await user.save();

    return {
      user: this.getUserSafeData(user),
      tokens,
      verificationToken // In production, send this via email
    };
  }

  /**
   * Logout user (revoke refresh token)
   * @param {string} refreshToken - Refresh token to revoke
   * @returns {boolean} Success status
   */
  async logout(refreshToken) {
    if (!refreshToken) {
      return true; // Already logged out
    }

    const user = await User.findOne({
      'security.refreshTokens.token': refreshToken
    });

    if (user) {
      user.revokeRefreshToken(refreshToken);
      await user.save();
    }

    return true;
  }

  /**
   * Logout from all devices
   * @param {string} userId - User ID
   * @returns {boolean} Success status
   */
  async logoutAllDevices(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    user.revokeAllRefreshTokens();
    await user.save();

    return true;
  }

  /**
   * Initiate password reset
   * @param {string} email - User email
   * @returns {string} Reset token (in production, send via email)
   */
  async initiatePasswordReset(email) {
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists
      return 'If the email exists, a reset link has been sent';
    }

    const resetToken = user.generatePasswordResetToken();
    await user.save();

    // In production, send email with reset link
    return resetToken;
  }

  /**
   * Reset password
   * @param {string} token - Reset token
   * @param {string} newPassword - New password
   * @returns {boolean} Success status
   */
  async resetPassword(token, newPassword) {
    const user = await User.findOne({
      'security.passwordResetExpires': { $gt: new Date() }
    });

    if (!user || !user.validatePasswordResetToken(token)) {
      throw new Error('Invalid or expired reset token');
    }

    // Update password
    user.password = newPassword;
    user.security.lastPasswordChange = new Date();
    user.security.passwordResetToken = undefined;
    user.security.passwordResetExpires = undefined;

    // Revoke all refresh tokens (force re-login)
    user.revokeAllRefreshTokens();

    await user.save();
    return true;
  }

  /**
   * Verify email
   * @param {string} token - Verification token
   * @returns {boolean} Success status
   */
  async verifyEmail(token) {
    const user = await User.findOne({
      'security.emailVerificationToken': { $exists: true }
    });

    if (!user || !user.validateEmailVerificationToken(token)) {
      throw new Error('Invalid verification token');
    }

    user.security.emailVerified = true;
    user.security.emailVerificationToken = undefined;
    await user.save();

    return true;
  }

  /**
   * Change password
   * @param {string} userId - User ID
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {boolean} Success status
   */
  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isValidPassword = await user.comparePassword(currentPassword);
    if (!isValidPassword) {
      throw new Error('Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    user.security.lastPasswordChange = new Date();

    // Revoke all refresh tokens except current session (optional)
    // user.revokeAllRefreshTokens();

    await user.save();
    return true;
  }

  /**
   * Get user safe data (without sensitive information)
   * @param {Object} user - User object
   * @returns {Object} Safe user data
   */
  getUserSafeData(user) {
    return {
      id: user._id || user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      rpgPreferences: user.rpgPreferences,
      social: user.social,
      stats: user.stats,
      settings: user.settings,
      emailVerified: user.security?.emailVerified || false,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  /**
   * Get user's active sessions
   * @param {string} userId - User ID
   * @returns {Array} Active sessions
   */
  async getUserSessions(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    return user.security.refreshTokens
      .filter(token => token.isActive && token.expiresAt > new Date())
      .map(token => ({
        id: token._id,
        createdAt: token.createdAt,
        expiresAt: token.expiresAt,
        deviceInfo: token.deviceInfo,
        isCurrentSession: false // This would need to be determined by comparing with current token
      }));
  }

  /**
   * Revoke specific session
   * @param {string} userId - User ID
   * @param {string} sessionId - Session ID (refresh token ID)
   * @returns {boolean} Success status
   */
  async revokeSession(userId, sessionId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const tokenIndex = user.security.refreshTokens.findIndex(
      token => token._id.toString() === sessionId
    );

    if (tokenIndex === -1) {
      throw new Error('Session not found');
    }

    user.security.refreshTokens[tokenIndex].isActive = false;
    await user.save();

    return true;
  }
}

module.exports = new AuthService();