const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  avatar: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 500,
    default: ''
  },
  rpgPreferences: {
    favoriteGenres: [{
      type: String,
      enum: ['Fantasy', 'Sci-Fi', 'Post-Apocalyptic', 'Medieval', 'Modern', 'Steampunk', 'Cyberpunk', 'Horror', 'Comedy', 'Romance']
    }],
    favoriteGames: [String],
    playStyle: {
      type: String,
      enum: ['Casual', 'Hardcore', 'Roleplayer', 'Min-Maxer', 'Explorer', 'Completionist'],
      default: 'Casual'
    },
    preferredGameLength: {
      type: String,
      enum: ['Short (1-10h)', 'Medium (10-50h)', 'Long (50-100h)', 'Epic (100h+)'],
      default: 'Medium (10-50h)'
    }
  },
  social: {
    followers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    following: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    isPublic: {
      type: Boolean,
      default: true
    }
  },
  stats: {
    charactersCreated: {
      type: Number,
      default: 0
    },
    questsCompleted: {
      type: Number,
      default: 0
    },
    journalEntries: {
      type: Number,
      default: 0
    },
    lastActive: {
      type: Date,
      default: Date.now
    }
  },
  settings: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      social: { type: Boolean, default: true }
    },
    privacy: {
      showOnlineStatus: { type: Boolean, default: true },
      showGameActivity: { type: Boolean, default: true },
      allowMessages: { type: Boolean, default: true }
    }
  },
  security: {
    refreshTokens: [{
      token: String,
      createdAt: { type: Date, default: Date.now },
      expiresAt: Date,
      deviceInfo: {
        userAgent: String,
        ip: String,
        deviceName: String
      },
      isActive: { type: Boolean, default: true }
    }],
    loginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    emailVerificationToken: String,
    emailVerified: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: String,
    lastPasswordChange: { type: Date, default: Date.now }
  }
}, {
  timestamps: true
});

// Indexes for performance
userSchema.index({ 'rpgPreferences.favoriteGenres': 1 });
userSchema.index({ 'stats.lastActive': -1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Account locking logic
userSchema.virtual('isLocked').get(function() {
  return !!(this.security.lockUntil && this.security.lockUntil > Date.now());
});

const maxLoginAttempts = 5;
const lockTime = 2 * 60 * 60 * 1000; // 2 hours

userSchema.methods.incLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.security.lockUntil && this.security.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { 'security.lockUntil': 1 },
      $set: { 'security.loginAttempts': 1 }
    });
  }
  
  const updates = { $inc: { 'security.loginAttempts': 1 } };
  
  // Lock account after max attempts
  if (this.security.loginAttempts + 1 >= maxLoginAttempts && !this.isLocked) {
    updates.$set = { 'security.lockUntil': Date.now() + lockTime };
  }
  
  return this.updateOne(updates);
};

userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: {
      'security.loginAttempts': 1,
      'security.lockUntil': 1
    }
  });
};

// Refresh token methods
userSchema.methods.generateRefreshToken = function(deviceInfo = {}) {
  const crypto = require('crypto');
  const refreshToken = crypto.randomBytes(32).toString('hex');
  
  const tokenData = {
    token: refreshToken,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    deviceInfo,
    isActive: true
  };
  
  this.security.refreshTokens.push(tokenData);
  
  // Keep only last 5 refresh tokens per user
  if (this.security.refreshTokens.length > 5) {
    this.security.refreshTokens = this.security.refreshTokens.slice(-5);
  }
  
  return refreshToken;
};

userSchema.methods.validateRefreshToken = function(token) {
  const tokenData = this.security.refreshTokens.find(
    t => t.token === token && t.isActive && t.expiresAt > new Date()
  );
  return !!tokenData;
};

userSchema.methods.revokeRefreshToken = function(token) {
  const tokenIndex = this.security.refreshTokens.findIndex(t => t.token === token);
  if (tokenIndex > -1) {
    this.security.refreshTokens[tokenIndex].isActive = false;
    return true;
  }
  return false;
};

userSchema.methods.revokeAllRefreshTokens = function() {
  this.security.refreshTokens.forEach(token => {
    token.isActive = false;
  });
};

// Password reset methods
userSchema.methods.generatePasswordResetToken = function() {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.security.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.security.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  
  return resetToken;
};

userSchema.methods.validatePasswordResetToken = function(token) {
  const crypto = require('crypto');
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  
  return this.security.passwordResetToken === hashedToken && 
         this.security.passwordResetExpires > new Date();
};

// Email verification methods
userSchema.methods.generateEmailVerificationToken = function() {
  const crypto = require('crypto');
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  this.security.emailVerificationToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');
  
  return verificationToken;
};

userSchema.methods.validateEmailVerificationToken = function(token) {
  const crypto = require('crypto');
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  
  return this.security.emailVerificationToken === hashedToken;
};

// Virtual for follower count
userSchema.virtual('followerCount').get(function() {
  return this.social.followers.length;
});

// Virtual for following count
userSchema.virtual('followingCount').get(function() {
  return this.social.following.length;
});

// Ensure virtuals are serialized
userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
