const mongoose = require('mongoose');

const modSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  displayName: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  version: {
    type: String,
    required: true
  },
  author: {
    type: String,
    required: true
  },
  // Game association
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  // Mod type and category
  category: {
    type: String,
    enum: ['Gameplay', 'Visual', 'Audio', 'UI', 'Content', 'Bugfix', 'Performance', 'Other'],
    default: 'Other'
  },
  modType: {
    type: String,
    enum: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content', 'Mixed'],
    default: 'Mixed'
  },
  // Installation information
  installationPath: {
    type: String,
    required: true
  },
  modFolder: {
    type: String,
    required: true
  },
  // File information
  files: [{
    path: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['File', 'Directory'],
      required: true
    },
    size: Number,
    lastModified: Date
  }],
  // Dependencies
  dependencies: [{
    name: {
      type: String,
      required: true
    },
    version: String,
    isRequired: {
      type: Boolean,
      default: true
    },
    isInstalled: {
      type: Boolean,
      default: false
    },
    downloadUrl: String
  }],
  // Conflicts
  conflicts: [{
    modId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mod'
    },
    modName: String,
    conflictType: {
      type: String,
      enum: ['File', 'Script', 'Asset', 'Critical'],
      default: 'File'
    },
    description: String
  }],
  // Load order
  loadOrder: {
    type: Number,
    default: 0
  },
  // Mod status
  isEnabled: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Installation metadata
  installedAt: {
    type: Date,
    default: Date.now
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  // Source information
  source: {
    type: String,
    enum: ['Nexus Mods', 'Steam Workshop', 'Manual', 'Other'],
    default: 'Manual'
  },
  sourceUrl: String,
  sourceId: String,
  // User notes
  userNotes: String,
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
modSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
modSchema.index({ gameId: 1, isEnabled: 1 });
modSchema.index({ gameId: 1, loadOrder: 1 });
modSchema.index({ name: 1, gameId: 1 });
modSchema.index({ category: 1, gameId: 1 });

module.exports = mongoose.model('Mod', modSchema);
