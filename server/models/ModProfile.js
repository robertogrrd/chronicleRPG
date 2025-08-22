const mongoose = require('mongoose');

const modProfileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: String,
  // Game association
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  // User who owns this profile
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Profile settings
  isDefault: {
    type: Boolean,
    default: false
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  // Mod configuration
  mods: [{
    modId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mod',
      required: true
    },
    isEnabled: {
      type: Boolean,
      default: true
    },
    loadOrder: {
      type: Number,
      default: 0
    },
    customSettings: mongoose.Schema.Types.Mixed
  }],
  // Profile metadata
  tags: [String],
  // Backup information
  backupPath: String,
  lastBackup: Date,
  // Profile status
  isActive: {
    type: Boolean,
    default: true
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastUsed: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
modProfileSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
modProfileSchema.index({ userId: 1, gameId: 1 });
modProfileSchema.index({ gameId: 1, isPublic: 1 });
modProfileSchema.index({ name: 1, userId: 1 });

module.exports = mongoose.model('ModProfile', modProfileSchema);
