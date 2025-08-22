const mongoose = require('mongoose');

const modBackupSchema = new mongoose.Schema({
  game: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  mods: [{
    modId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mod',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    version: {
      type: String
    },
    loadOrder: {
      type: Number,
      default: 0
    }
  }],
  modCount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isAutomatic: {
    type: Boolean,
    default: false
  },
  backupSize: {
    type: Number, // Size in bytes
    default: 0
  },
  backupPath: {
    type: String, // File system path to backup
    trim: true
  },
  metadata: {
    gameVersion: String,
    moddingFramework: String,
    totalFileCount: Number,
    compressionType: {
      type: String,
      enum: ['zip', 'tar', '7z', 'none'],
      default: 'zip'
    }
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
modBackupSchema.index({ game: 1, createdAt: -1 });
modBackupSchema.index({ createdBy: 1, createdAt: -1 });
modBackupSchema.index({ isAutomatic: 1 });

// Virtual for formatted backup size
modBackupSchema.virtual('formattedSize').get(function() {
  if (this.backupSize === 0) return '0 B';
  
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(this.backupSize) / Math.log(1024));
  return `${(this.backupSize / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
});

// Virtual for age of backup
modBackupSchema.virtual('age').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
});

// Method to get backup statistics
modBackupSchema.statics.getBackupStats = async function(gameId) {
  const stats = await this.aggregate([
    { $match: { game: new mongoose.Types.ObjectId(gameId) } },
    {
      $group: {
        _id: null,
        totalBackups: { $sum: 1 },
        totalSize: { $sum: '$backupSize' },
        automaticBackups: { $sum: { $cond: ['$isAutomatic', 1, 0] } },
        manualBackups: { $sum: { $cond: ['$isAutomatic', 0, 1] } },
        oldestBackup: { $min: '$createdAt' },
        newestBackup: { $max: '$createdAt' }
      }
    }
  ]);
  
  return stats[0] || {
    totalBackups: 0,
    totalSize: 0,
    automaticBackups: 0,
    manualBackups: 0,
    oldestBackup: null,
    newestBackup: null
  };
};

// Method to clean up old automatic backups
modBackupSchema.statics.cleanupOldBackups = async function(gameId, maxAge = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - maxAge);
  
  const result = await this.deleteMany({
    game: gameId,
    isAutomatic: true,
    createdAt: { $lt: cutoffDate }
  });
  
  return result.deletedCount;
};

// Method to validate backup integrity
modBackupSchema.methods.validateIntegrity = async function() {
  // Check if all referenced mods still exist
  const Mod = mongoose.model('Mod');
  const existingMods = await Mod.find({
    _id: { $in: this.mods.map(m => m.modId) }
  });
  
  const missingMods = this.mods.filter(backupMod => 
    !existingMods.find(existingMod => 
      existingMod._id.toString() === backupMod.modId.toString()
    )
  );
  
  return {
    isValid: missingMods.length === 0,
    missingMods: missingMods,
    integrityScore: Math.max(0, 100 - (missingMods.length / this.mods.length) * 100)
  };
};

// Pre-save middleware to update mod count
modBackupSchema.pre('save', function(next) {
  this.modCount = this.mods.length;
  next();
});

// Pre-save middleware to validate backup size
modBackupSchema.pre('save', function(next) {
  if (this.backupSize < 0) {
    this.backupSize = 0;
  }
  next();
});

const ModBackup = mongoose.model('ModBackup', modBackupSchema);

module.exports = ModBackup;
