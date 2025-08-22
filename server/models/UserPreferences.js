const mongoose = require('mongoose');

const UserPreferencesSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  gamingProfile: {
    preferredGenres: [{
      type: String,
      enum: ['rpg', 'mmo', 'action', 'strategy', 'sandbox', 'tabletop', 'card', 'simulation']
    }],
    difficultyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'expert', 'master'],
      default: 'intermediate'
    },
    playstyle: {
      type: String,
      enum: ['aggressive', 'defensive', 'balanced', 'supportive', 'stealth', 'hybrid'],
      default: 'balanced'
    },
    sessionFrequency: {
      type: Number,
      min: 0,
      default: 0
    },
    averageSessionLength: {
      type: Number,
      min: 0,
      default: 0
    },
    preferredGameSystems: [String],
    favoriteGames: [String]
  },
  aiInteractions: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    feature: {
      type: String,
      enum: ['buildOptimization', 'modCreation', 'characterCreation', 'socialFeatures', 'modDiscovery']
    },
    input: String,
    output: String,
    userRating: {
      type: Number,
      min: 1,
      max: 5
    },
    feedback: String,
    context: mongoose.Schema.Types.Mixed,
    success: Boolean
  }],
  learningWeights: {
    buildOptimization: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    modCreation: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    characterCreation: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    socialFeatures: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    modDiscovery: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    }
  },
  preferences: {
    aiAssistanceLevel: {
      type: String,
      enum: ['minimal', 'moderate', 'extensive'],
      default: 'moderate'
    },
    privacyLevel: {
      type: String,
      enum: ['public', 'friends', 'private'],
      default: 'friends'
    },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true }
    }
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
UserPreferencesSchema.index({ userId: 1 });
UserPreferencesSchema.index({ 'gamingProfile.preferredGenres': 1 });
UserPreferencesSchema.index({ 'aiInteractions.timestamp': 1 });

// Update timestamp on save
UserPreferencesSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('UserPreferences', UserPreferencesSchema);
