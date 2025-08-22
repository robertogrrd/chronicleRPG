const mongoose = require('mongoose');

const characterAnalyticsSchema = new mongoose.Schema({
  // Character reference
  characterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Character',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Performance metrics
  performanceMetrics: {
    combat: {
      score: { type: Number, min: 0, max: 100, default: 0 },
      breakdown: {
        damageOutput: { type: Number, min: 0, max: 100 },
        survivability: { type: Number, min: 0, max: 100 },
        tacticalAwareness: { type: Number, min: 0, max: 100 },
        resourceManagement: { type: Number, min: 0, max: 100 }
      },
      lastUpdated: { type: Date, default: Date.now }
    },
    social: {
      score: { type: Number, min: 0, max: 100, default: 0 },
      breakdown: {
        persuasion: { type: Number, min: 0, max: 100 },
        deception: { type: Number, min: 0, max: 100 },
        intimidation: { type: Number, min: 0, max: 100 },
        insight: { type: Number, min: 0, max: 100 }
      },
      lastUpdated: { type: Date, default: Date.now }
    },
    exploration: {
      score: { type: Number, min: 0, max: 100, default: 0 },
      breakdown: {
        perception: { type: Number, min: 0, max: 100 },
        investigation: { type: Number, min: 0, max: 100 },
        survival: { type: Number, min: 0, max: 100 },
        navigation: { type: Number, min: 0, max: 100 }
      },
      lastUpdated: { type: Date, default: Date.now }
    },
    utility: {
      score: { type: Number, min: 0, max: 100, default: 0 },
      breakdown: {
        crafting: { type: Number, min: 0, max: 100 },
        healing: { type: Number, min: 0, max: 100 },
        buffing: { type: Number, min: 0, max: 100 },
        utility: { type: Number, min: 0, max: 100 }
      },
      lastUpdated: { type: Date, default: Date.now }
    }
  },
  
  // Overall performance score
  overallScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // Performance trends over time
  performanceHistory: [{
    date: { type: Date, required: true },
    overallScore: { type: Number, min: 0, max: 100 },
    combatScore: { type: Number, min: 0, max: 100 },
    socialScore: { type: Number, min: 0, max: 100 },
    explorationScore: { type: Number, min: 0, max: 100 },
    utilityScore: { type: Number, min: 0, max: 100 },
    notes: String
  }],
  
  // Session data
  sessions: [{
    date: { type: Date, required: true },
    duration: { type: Number, default: 0 }, // in minutes
    achievements: [String],
    challenges: [String],
    performance: {
      type: String,
      enum: ['Poor', 'Fair', 'Good', 'Excellent', 'Outstanding']
    },
    notes: String
  }],
  
  // Character development tracking
  levelProgress: [{
    level: { type: Number, required: true },
    achievedAt: { type: Date, required: true },
    keyMilestones: [String],
    challenges: [String]
  }],
  
  // Skill usage analytics
  skillUsage: [{
    skillName: { type: String, required: true },
    usageCount: { type: Number, default: 0 },
    successRate: { type: Number, min: 0, max: 100, default: 0 },
    lastUsed: { type: Date, default: Date.now },
    effectiveness: { type: Number, min: 0, max: 100, default: 0 }
  }],
  
  // Combat analytics
  combatStats: {
    totalBattles: { type: Number, default: 0 },
    victories: { type: Number, default: 0 },
    defeats: { type: Number, default: 0 },
    averageDamageDealt: { type: Number, default: 0 },
    averageDamageTaken: { type: Number, default: 0 },
    criticalHits: { type: Number, default: 0 },
    criticalMisses: { type: Number, default: 0 },
    healingProvided: { type: Number, default: 0 },
    statusEffectsApplied: { type: Number, default: 0 }
  },
  
  // Social interaction analytics
  socialStats: {
    totalInteractions: { type: Number, default: 0 },
    successfulPersuasions: { type: Number, default: 0 },
    failedPersuasions: { type: Number, default: 0 },
    alliancesFormed: { type: Number, default: 0 },
    conflictsResolved: { type: Number, default: 0 },
    informationGathered: { type: Number, default: 0 }
  },
  
  // Exploration analytics
  explorationStats: {
    areasDiscovered: { type: Number, default: 0 },
    secretsFound: { type: Number, default: 0 },
    trapsDisarmed: { type: Number, default: 0 },
    puzzlesSolved: { type: Number, default: 0 },
    resourcesGathered: { type: Number, default: 0 }
  },
  
  // AI-generated recommendations
  recommendations: [{
    category: {
      type: String,
      enum: ['Combat', 'Social', 'Exploration', 'Utility', 'General']
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical']
    },
    description: String,
    suggestedActions: [String],
    expectedImprovement: String,
    generatedAt: { type: Date, default: Date.now },
    isImplemented: { type: Boolean, default: false }
  }],
  
  // Comparison data for benchmarking
  comparisonData: {
    partyAverage: {
      overallScore: { type: Number, min: 0, max: 100 },
      combatScore: { type: Number, min: 0, max: 100 },
      socialScore: { type: Number, min: 0, max: 100 },
      explorationScore: { type: Number, min: 0, max: 100 },
      utilityScore: { type: Number, min: 0, max: 100 }
    },
    percentileRank: {
      overall: { type: Number, min: 1, max: 100 },
      combat: { type: Number, min: 1, max: 100 },
      social: { type: Number, min: 1, max: 100 },
      exploration: { type: Number, min: 1, max: 100 },
      utility: { type: Number, min: 1, max: 100 }
    }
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
  lastAnalysis: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
characterAnalyticsSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate overall score based on performance metrics
characterAnalyticsSchema.methods.calculateOverallScore = function() {
  const combat = this.performanceMetrics.combat.score;
  const social = this.performanceMetrics.social.score;
  const exploration = this.performanceMetrics.exploration.score;
  const utility = this.performanceMetrics.utility.score;
  
  this.overallScore = Math.round((combat + social + exploration + utility) / 4);
  return this.overallScore;
};

// Add performance history entry
characterAnalyticsSchema.methods.addPerformanceEntry = function(entry) {
  this.performanceHistory.push(entry);
  this.calculateOverallScore();
  this.lastAnalysis = new Date();
};

// Indexes for faster queries
characterAnalyticsSchema.index({ characterId: 1, userId: 1 });
characterAnalyticsSchema.index({ overallScore: -1 });
characterAnalyticsSchema.index({ 'performanceMetrics.combat.score': -1 });
characterAnalyticsSchema.index({ 'performanceMetrics.social.score': -1 });
characterAnalyticsSchema.index({ 'performanceMetrics.exploration.score': -1 });
characterAnalyticsSchema.index({ 'performanceMetrics.utility.score': -1 });
characterAnalyticsSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('CharacterAnalytics', characterAnalyticsSchema);
