const mongoose = require('mongoose');

const CharacterHistorySchema = new mongoose.Schema({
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
  buildEvolution: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    version: {
      type: String,
      required: true
    },
    stats: {
      primary: mongoose.Schema.Types.Mixed,
      derived: mongoose.Schema.Types.Mixed,
      skills: mongoose.Schema.Types.Mixed
    },
    gear: {
      weapons: [mongoose.Schema.Types.Mixed],
      armor: [mongoose.Schema.Types.Mixed],
      accessories: [mongoose.Schema.Types.Mixed]
    },
    skills: [mongoose.Schema.Types.Mixed],
    aiRecommendations: [{
      type: String,
      category: String,
      confidence: Number,
      reasoning: String
    }],
    userDecisions: [{
      type: String,
      category: String,
      reasoning: String,
      outcome: String
    }],
    performance: {
      combatRating: Number,
      utilityRating: Number,
      overallRating: Number
    },
    changeReason: String,
    aiGenerated: Boolean
  }],
  sessionData: [{
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session'
    },
    date: {
      type: Date,
      required: true
    },
    duration: Number, // in minutes
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign'
    },
    notes: String,
    decisions: [{
      type: String,
      category: String,
      description: String,
      outcome: String,
      impact: String
    }],
    challenges: [{
      type: String,
      difficulty: String,
      resolution: String,
      lessons: String
    }],
    performance: {
      combatEffectiveness: Number,
      roleFulfillment: Number,
      teamContribution: Number,
      overallSatisfaction: Number
    },
    aiInsights: [{
      type: String,
      category: String,
      suggestion: String,
      implemented: Boolean
    }]
  }],
  relationships: [{
    relatedCharacterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Character'
    },
    relationshipType: {
      type: String,
      enum: ['ally', 'rival', 'mentor', 'student', 'partner', 'enemy', 'neutral']
    },
    synergyScore: {
      type: Number,
      min: -1,
      max: 1,
      default: 0
    },
    conflictAreas: [String],
    complementaryStrengths: [String],
    sharedExperiences: [{
      sessionId: mongoose.Schema.Types.ObjectId,
      description: String,
      impact: String
    }],
    notes: String,
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  }],
  learningPatterns: {
    preferredBuildStyles: [String],
    successfulStrategies: [String],
    areasForImprovement: [String],
    adaptationSpeed: {
      type: String,
      enum: ['slow', 'moderate', 'fast', 'expert'],
      default: 'moderate'
    }
  },
  aiCollaboration: {
    totalInteractions: {
      type: Number,
      default: 0
    },
    successfulRecommendations: {
      type: Number,
      default: 0
    },
    userSatisfaction: {
      type: Number,
      min: 1,
      max: 5,
      default: 3
    },
    learningProgress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
CharacterHistorySchema.index({ characterId: 1 });
CharacterHistorySchema.index({ userId: 1 });
CharacterHistorySchema.index({ 'buildEvolution.timestamp': 1 });
CharacterHistorySchema.index({ 'sessionData.date': 1 });
CharacterHistorySchema.index({ 'relationships.relatedCharacterId': 1 });

// Virtual for current build version
CharacterHistorySchema.virtual('currentBuild').get(function() {
  if (this.buildEvolution.length === 0) return null;
  return this.buildEvolution[this.buildEvolution.length - 1];
});

// Virtual for build count
CharacterHistorySchema.virtual('buildCount').get(function() {
  return this.buildEvolution.length;
});

// Virtual for total session time
CharacterHistorySchema.virtual('totalSessionTime').get(function() {
  return this.sessionData.reduce((total, session) => total + (session.duration || 0), 0);
});

// Method to add new build version
CharacterHistorySchema.methods.addBuildVersion = function(buildData) {
  const version = `v${this.buildEvolution.length + 1}.0`;
  this.buildEvolution.push({
    ...buildData,
    version,
    timestamp: new Date()
  });
  return this.save();
};

// Method to add session data
CharacterHistorySchema.methods.addSessionData = function(sessionData) {
  this.sessionData.push({
    ...sessionData,
    date: new Date()
  });
  return this.save();
};

// Method to update relationships
CharacterHistorySchema.methods.updateRelationship = function(characterId, relationshipData) {
  const existingIndex = this.relationships.findIndex(
    rel => rel.relatedCharacterId.toString() === characterId.toString()
  );
  
  if (existingIndex >= 0) {
    this.relationships[existingIndex] = {
      ...this.relationships[existingIndex],
      ...relationshipData,
      lastUpdated: new Date()
    };
  } else {
    this.relationships.push({
      relatedCharacterId: characterId,
      ...relationshipData,
      lastUpdated: new Date()
    });
  }
  
  return this.save();
};

module.exports = mongoose.model('CharacterHistory', CharacterHistorySchema);
