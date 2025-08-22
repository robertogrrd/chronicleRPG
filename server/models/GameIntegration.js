const mongoose = require('mongoose');

const gameIntegrationSchema = new mongoose.Schema({
  // User who owns this integration
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Game information
  gameName: {
    type: String,
    required: true,
    trim: true
  },
  gameSlug: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  gameType: {
    type: String,
    required: true,
    enum: ['RPG', 'MMO', 'Strategy', 'Adventure', 'Simulation', 'Other']
  },
  platform: {
    type: String,
    required: true,
    enum: ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobile', 'Other']
  },
  
  // Connection settings
  connectionType: {
    type: String,
    required: true,
    enum: ['API', 'File Sync', 'Mod Manager', 'Cloud Sync', 'Manual']
  },
  connectionStatus: {
    type: String,
    required: true,
    enum: ['Connected', 'Disconnected', 'Error', 'Connecting', 'Maintenance'],
    default: 'Disconnected'
  },
  
  // API configuration
  apiConfig: {
    baseUrl: String,
    apiKey: String,
    apiSecret: String,
    accessToken: String,
    refreshToken: String,
    tokenExpiry: Date,
    rateLimit: {
      requests: Number,
      window: Number // in seconds
    }
  },
  
  // File synchronization settings
  fileSync: {
    enabled: { type: Boolean, default: false },
    sourcePath: String,
    destinationPath: String,
    syncInterval: { type: Number, default: 300 }, // in seconds
    lastSync: Date,
    syncMode: {
      type: String,
      enum: ['One-way', 'Two-way', 'Selective'],
      default: 'One-way'
    },
    includePatterns: [String],
    excludePatterns: [String]
  },
  
  // Data synchronization
  dataSync: {
    enabled: { type: Boolean, default: false },
    syncTypes: [{
      type: String,
      enum: ['Characters', 'Progress', 'Inventory', 'Achievements', 'Settings', 'Mods']
    }],
    lastSync: Date,
    syncStatus: {
      type: String,
      enum: ['Idle', 'Syncing', 'Completed', 'Failed', 'Partial'],
      default: 'Idle'
    },
    syncErrors: [{
      timestamp: { type: Date, default: Date.now },
      error: String,
      details: String
    }]
  },
  
  // Security settings
  security: {
    encryptionEnabled: { type: Boolean, default: true },
    encryptionMethod: {
      type: String,
      enum: ['AES-256', 'ChaCha20', 'None'],
      default: 'AES-256'
    },
    ipWhitelist: [String],
    requireAuthentication: { type: Boolean, default: true },
    sessionTimeout: { type: Number, default: 3600 }, // in seconds
    maxFailedAttempts: { type: Number, default: 5 }
  },
  
  // Backup and recovery
  backup: {
    enabled: { type: Boolean, default: true },
    frequency: {
      type: String,
      enum: ['Daily', 'Weekly', 'Monthly', 'On Change'],
      default: 'Weekly'
    },
    retention: { type: Number, default: 30 }, // days
    lastBackup: Date,
    backupPath: String,
    compression: { type: Boolean, default: true }
  },
  
  // Monitoring and alerts
  monitoring: {
    enabled: { type: Boolean, default: true },
    healthCheckInterval: { type: Number, default: 300 }, // in seconds
    alertThresholds: {
      connectionFailures: { type: Number, default: 3 },
      syncFailures: { type: Number, default: 5 },
      responseTime: { type: Number, default: 5000 } // in milliseconds
    },
    notifications: {
      email: { type: Boolean, default: false },
      push: { type: Boolean, default: false },
      webhook: { type: Boolean, default: false }
    }
  },
  
  // Performance metrics
  performance: {
    averageResponseTime: { type: Number, default: 0 },
    successRate: { type: Number, min: 0, max: 100, default: 100 },
    totalRequests: { type: Number, default: 0 },
    failedRequests: { type: Number, default: 0 },
    lastPerformanceCheck: Date
  },
  
  // Integration metadata
  metadata: {
    version: String,
    lastUpdated: Date,
    changelog: [String],
    compatibility: {
      minVersion: String,
      maxVersion: String,
      testedVersions: [String]
    },
    features: [String],
    limitations: [String]
  },
  
  // User preferences
  preferences: {
    autoSync: { type: Boolean, default: true },
    syncOnStartup: { type: Boolean, default: true },
    syncOnChange: { type: Boolean, default: false },
    conflictResolution: {
      type: String,
      enum: ['Keep Local', 'Keep Remote', 'Ask User', 'Merge'],
      default: 'Ask User'
    },
    notifications: {
      syncComplete: { type: Boolean, default: true },
      syncErrors: { type: Boolean, default: true },
      connectionIssues: { type: Boolean, default: true }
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
  lastConnected: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
gameIntegrationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Methods for connection management
gameIntegrationSchema.methods.testConnection = async function() {
  try {
    // This would implement actual connection testing logic
    this.connectionStatus = 'Connected';
    this.lastConnected = new Date();
    await this.save();
    return { success: true, message: 'Connection successful' };
  } catch (error) {
    this.connectionStatus = 'Error';
    await this.save();
    return { success: false, message: error.message };
  }
};

gameIntegrationSchema.methods.syncData = async function() {
  try {
    this.dataSync.syncStatus = 'Syncing';
    this.dataSync.lastSync = new Date();
    await this.save();
    
    // This would implement actual data synchronization logic
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate sync time
    
    this.dataSync.syncStatus = 'Completed';
    await this.save();
    return { success: true, message: 'Data synchronized successfully' };
  } catch (error) {
    this.dataSync.syncStatus = 'Failed';
    this.dataSync.syncErrors.push({
      timestamp: new Date(),
      error: error.message,
      details: error.stack
    });
    await this.save();
    return { success: false, message: error.message };
  }
};

// Indexes for faster queries
gameIntegrationSchema.index({ userId: 1, gameSlug: 1 });
gameIntegrationSchema.index({ connectionStatus: 1 });
gameIntegrationSchema.index({ 'dataSync.syncStatus': 1 });
gameIntegrationSchema.index({ lastConnected: -1 });
gameIntegrationSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('GameIntegration', gameIntegrationSchema);
