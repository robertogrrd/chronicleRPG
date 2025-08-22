const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  slug: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  genre: {
    type: String,
    enum: ['RPG', 'Action RPG', 'CRPG', 'JRPG', 'Strategy RPG'],
    default: 'RPG'
  },
  developer: {
    type: String,
    required: true
  },
  publisher: {
    type: String,
    required: true
  },
  releaseDate: {
    type: Date
  },
  // Modding support information
  moddingSupport: {
    type: String,
    enum: ['Full', 'Partial', 'Limited', 'None'],
    default: 'Full'
  },
  // Game installation paths
  commonPaths: [{
    platform: {
      type: String,
      enum: ['Steam', 'GOG', 'Epic', 'Origin', 'Uplay', 'Manual'],
      required: true
    },
    path: {
      type: String,
      required: true
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  }],
  // Modding requirements
  moddingRequirements: [{
    name: {
      type: String,
      required: true
    },
    description: String,
    isRequired: {
      type: Boolean,
      default: true
    },
    downloadUrl: String,
    version: String
  }],
  // Supported mod types
  supportedModTypes: [{
    type: String,
    enum: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content']
  }],
  // Game-specific modding info
  moddingInfo: {
    modFolder: {
      type: String,
      default: 'mods'
    },
    pluginFolder: {
      type: String,
      default: 'plugins'
    },
    scriptFolder: {
      type: String,
      default: 'scripts'
    },
    configFile: String,
    loadOrderFile: String
  },
  // Game status
  isActive: {
    type: Boolean,
    default: true
  },
  // Metadata
  icon: String,
  banner: String,
  website: String,
  steamAppId: String,
  gogId: String,
  epicId: String,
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
gameSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
gameSchema.index({ slug: 1, isActive: 1 });
gameSchema.index({ genre: 1, isActive: 1 });
gameSchema.index({ 'commonPaths.platform': 1 });

module.exports = mongoose.model('Game', gameSchema);
