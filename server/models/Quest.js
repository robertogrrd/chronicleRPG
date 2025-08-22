const mongoose = require('mongoose');

const questSchema = new mongoose.Schema({
  // Basic quest information
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  summary: {
    type: String,
    required: true
  },
  
  // Quest parameters
  gameSystem: {
    type: String,
    required: true,
    enum: ['D&D 5e', 'Pathfinder 2e', 'Cyberpunk RED', 'Call of Cthulhu', 'Starfinder', 'Other']
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['Easy', 'Medium', 'Hard', 'Epic']
  },
  length: {
    type: String,
    required: true,
    enum: ['Short', 'Medium', 'Long', 'Campaign']
  },
  genre: {
    type: String,
    required: true,
    enum: ['Fantasy', 'Sci-Fi', 'Horror', 'Mystery', 'Adventure', 'Political', 'Survival', 'Other']
  },
  
  // Party requirements
  partySize: {
    min: { type: Number, required: true, min: 1 },
    max: { type: Number, required: true, min: 1 }
  },
  levelRange: {
    min: { type: Number, required: true, min: 1 },
    max: { type: Number, required: true, min: 20 }
  },
  
  // Quest elements
  complexity: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  elements: [{
    type: String,
    enum: ['Combat', 'Puzzles', 'Social', 'Exploration', 'Stealth', 'Magic', 'Technology', 'Investigation']
  }],
  themes: [{
    type: String,
    enum: ['Revenge', 'Discovery', 'Survival', 'Power', 'Love', 'Betrayal', 'Redemption', 'Corruption', 'Justice', 'Freedom']
  }],
  
  // Quest content
  objectives: [{
    description: String,
    isOptional: { type: Boolean, default: false },
    reward: String
  }],
  npcs: [{
    name: String,
    role: String,
    description: String,
    isHostile: { type: Boolean, default: false }
  }],
  locations: [{
    name: String,
    description: String,
    type: String,
    isKeyLocation: { type: Boolean, default: false }
  }],
  rewards: [{
    type: String,
    description: String,
    rarity: {
      type: String,
      enum: ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary']
    }
  }],
  
  // AI generation metadata
  aiPrompt: {
    type: String,
    required: true
  },
  aiModel: {
    type: String,
    default: 'gpt-4'
  },
  generationSettings: {
    creativity: { type: Number, min: 0, max: 1, default: 0.7 },
    detailLevel: { type: Number, min: 1, max: 5, default: 3 }
  },
  
  // User interaction
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  
  // Usage tracking
  timesUsed: {
    type: Number,
    default: 0
  },
  rating: {
    average: { type: Number, min: 1, max: 5, default: 0 },
    count: { type: Number, default: 0 }
  },
  
  // Tags and categorization
  tags: [String],
  estimatedPlayTime: {
    hours: Number,
    sessions: Number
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
questSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for faster queries
questSchema.index({ createdBy: 1, createdAt: -1 });
questSchema.index({ gameSystem: 1, difficulty: 1 });
questSchema.index({ genre: 1, complexity: 1 });
questSchema.index({ isPublic: 1, rating: -1 });
questSchema.index({ tags: 1 });

// Virtual for average rating
questSchema.virtual('averageRating').get(function() {
  return this.rating.count > 0 ? this.rating.average : 0;
});

// Ensure virtual fields are serialized
questSchema.set('toJSON', { virtuals: true });
questSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Quest', questSchema);
