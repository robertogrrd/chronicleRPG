const mongoose = require('mongoose');

const characterSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  game: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    system: {
      type: String,
      enum: ['D&D 5e', 'Pathfinder', 'Skyrim', 'Witcher 3', 'Mass Effect', 'Dragon Age', 'Fallout', 'Cyberpunk 2077', 'Baldur\'s Gate', 'Custom'],
      default: 'Custom'
    },
    version: String,
    platform: {
      type: String,
      enum: ['PC', 'PS4', 'PS5', 'Xbox One', 'Xbox Series X', 'Switch', 'Mobile', 'Tabletop'],
      default: 'PC'
    }
  },
  appearance: {
    portrait: String,
    race: String,
    class: String,
    level: {
      type: Number,
      min: 1,
      default: 1
    },
    description: String,
    customVisuals: [String] // URLs to custom images
  },
  stats: {
    primary: {
      strength: { type: Number, default: 10 },
      dexterity: { type: Number, default: 10 },
      constitution: { type: Number, default: 10 },
      intelligence: { type: Number, default: 10 },
      wisdom: { type: Number, default: 10 },
      charisma: { type: Number, default: 10 }
    },
    derived: {
      health: { type: Number, default: 10 },
      mana: { type: Number, default: 10 },
      armor: { type: Number, default: 0 },
      damage: { type: Number, default: 1 }
    },
    custom: [{
      name: String,
      value: Number,
      description: String
    }]
  },
  build: {
    skills: [{
      name: String,
      level: Number,
      description: String,
      category: String
    }],
    abilities: [{
      name: String,
      description: String,
      cooldown: String,
      cost: String
    }],
    equipment: [{
      name: String,
      type: String,
      stats: mongoose.Schema.Types.Mixed,
      rarity: {
        type: String,
        enum: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Unique'],
        default: 'Common'
      },
      description: String
    }],
    spells: [{
      name: String,
      level: Number,
      school: String,
      description: String,
      components: [String]
    }]
  },
  progression: {
    experience: {
      type: Number,
      default: 0
    },
    achievements: [{
      name: String,
      description: String,
      dateEarned: Date,
      icon: String
    }],
    quests: [{
      name: String,
      status: {
        type: String,
        enum: ['Not Started', 'In Progress', 'Completed', 'Failed'],
        default: 'Not Started'
      },
      progress: Number,
      description: String,
      rewards: [String]
    }],
    relationships: [{
      npcName: String,
      type: String,
      status: String,
      description: String
    }]
  },
  notes: {
    backstory: String,
    personality: String,
    goals: [String],
    fears: [String],
    customNotes: String
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [String],
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Indexes for performance
characterSchema.index({ owner: 1 });
characterSchema.index({ 'game.name': 1 });
characterSchema.index({ 'game.system': 1 });
characterSchema.index({ tags: 1 });
characterSchema.index({ isPublic: 1 });
characterSchema.index({ 'rating.average': -1 });

// Virtual for total skill points
characterSchema.virtual('totalSkillPoints').get(function() {
  return this.build.skills.reduce((total, skill) => total + skill.level, 0);
});

// Virtual for character power level
characterSchema.virtual('powerLevel').get(function() {
  const baseStats = Object.values(this.stats.primary).reduce((sum, stat) => sum + stat, 0);
  const derivedStats = this.stats.derived.health + this.stats.derived.mana;
  const skillBonus = this.totalSkillPoints * 0.5;
  return Math.round((baseStats + derivedStats + skillBonus) / 10);
});

// Method to update character level based on experience
characterSchema.methods.updateLevel = function() {
  // Simple level calculation - can be customized per game system
  const newLevel = Math.floor(this.progression.experience / 1000) + 1;
  if (newLevel !== this.appearance.level) {
    this.appearance.level = newLevel;
    return true; // Level changed
  }
  return false; // No level change
};

// Ensure virtuals are serialized
characterSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Character', characterSchema);
