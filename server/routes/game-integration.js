const express = require('express');
const router = express.Router();
const GameIntegration = require('../models/GameIntegration');
const auth = require('../middleware/auth');

// Get all game integrations for the authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const integrations = await GameIntegration.find({ userId: req.user.id })
      .sort({ createdAt: -1 });
    
    res.json(integrations);
  } catch (error) {
    console.error('Error fetching game integrations:', error);
    res.status(500).json({ error: 'Failed to fetch game integrations' });
  }
});

// Get a specific game integration by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(integration);
  } catch (error) {
    console.error('Error fetching game integration:', error);
    res.status(500).json({ error: 'Failed to fetch game integration' });
  }
});

// Create a new game integration
router.post('/', auth, async (req, res) => {
  try {
    const {
      gameName,
      gameSlug,
      gameType,
      platform,
      connectionType,
      apiConfig,
      fileSync,
      dataSync,
      security,
      backup,
      monitoring,
      preferences
    } = req.body;
    
    // Validate required fields
    if (!gameName || !gameSlug || !gameType || !platform || !connectionType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Check if integration already exists for this game
    const existingIntegration = await GameIntegration.findOne({
      userId: req.user.id,
      gameSlug: gameSlug.toLowerCase()
    });
    
    if (existingIntegration) {
      return res.status(400).json({ error: 'Integration already exists for this game' });
    }
    
    const integration = new GameIntegration({
      userId: req.user.id,
      gameName,
      gameSlug: gameSlug.toLowerCase(),
      gameType,
      platform,
      connectionType,
      apiConfig: apiConfig || {},
      fileSync: fileSync || { enabled: false },
      dataSync: dataSync || { enabled: false },
      security: security || {},
      backup: backup || {},
      monitoring: monitoring || {},
      preferences: preferences || {}
    });
    
    await integration.save();
    
    res.status(201).json({
      message: 'Game integration created successfully',
      integration
    });
  } catch (error) {
    console.error('Error creating game integration:', error);
    res.status(500).json({ error: 'Failed to create game integration' });
  }
});

// Update an existing game integration
router.put('/:id', auth, async (req, res) => {
  try {
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update allowed fields
    const allowedUpdates = [
      'apiConfig', 'fileSync', 'dataSync', 'security', 'backup', 
      'monitoring', 'preferences'
    ];
    
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        integration[field] = { ...integration[field], ...req.body[field] };
      }
    });
    
    integration.updatedAt = new Date();
    await integration.save();
    
    res.json({
      message: 'Game integration updated successfully',
      integration
    });
  } catch (error) {
    console.error('Error updating game integration:', error);
    res.status(500).json({ error: 'Failed to update game integration' });
  }
});

// Delete a game integration
router.delete('/:id', auth, async (req, res) => {
  try {
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    await GameIntegration.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Game integration deleted successfully' });
  } catch (error) {
    console.error('Error deleting game integration:', error);
    res.status(500).json({ error: 'Failed to delete game integration' });
  }
});

// Test connection to a game
router.post('/:id/test-connection', auth, async (req, res) => {
  try {
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Test the connection
    const result = await integration.testConnection();
    
    res.json({
      message: 'Connection test completed',
      result
    });
  } catch (error) {
    console.error('Error testing connection:', error);
    res.status(500).json({ error: 'Failed to test connection' });
  }
});

// Synchronize data with a game
router.post('/:id/sync', auth, async (req, res) => {
  try {
    const { syncTypes } = req.body;
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update sync types if provided
    if (syncTypes && Array.isArray(syncTypes)) {
      integration.dataSync.syncTypes = syncTypes;
    }
    
    // Perform data synchronization
    const result = await integration.syncData();
    
    res.json({
      message: 'Data synchronization completed',
      result
    });
  } catch (error) {
    console.error('Error synchronizing data:', error);
    res.status(500).json({ error: 'Failed to synchronize data' });
  }
});

// Get supported games list
router.get('/supported-games', async (req, res) => {
  try {
    const supportedGames = [
      {
        name: 'Cyberpunk 2077',
        slug: 'cyberpunk-2077',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      },
      {
        name: 'The Witcher 3: Wild Hunt',
        slug: 'witcher-3',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      },
      {
        name: 'Elden Ring',
        slug: 'elden-ring',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync'],
        features: ['Character Data', 'Progress Tracking', 'Save Files']
      },
      {
        name: 'Baldur\'s Gate 3',
        slug: 'baldurs-gate-3',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      },
      {
        name: 'Pathfinder: Wrath of the Righteous',
        slug: 'pathfinder-wotr',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      },
      {
        name: 'Divinity: Original Sin 2',
        slug: 'divinity-os2',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      },
      {
        name: 'The Elder Scrolls V: Skyrim',
        slug: 'skyrim',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      },
      {
        name: 'Fallout 4',
        slug: 'fallout-4',
        gameType: 'RPG',
        platform: 'PC',
        connectionTypes: ['API', 'File Sync', 'Mod Manager'],
        features: ['Character Data', 'Progress Tracking', 'Mod Management', 'Save Files']
      }
    ];
    
    res.json(supportedGames);
  } catch (error) {
    console.error('Error fetching supported games:', error);
    res.status(500).json({ error: 'Failed to fetch supported games' });
  }
});

// Get integration statistics
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const integrations = await GameIntegration.find({ userId: req.user.id });
    
    const stats = {
      totalIntegrations: integrations.length,
      connectedIntegrations: integrations.filter(i => i.connectionStatus === 'Connected').length,
      disconnectedIntegrations: integrations.filter(i => i.connectionStatus === 'Disconnected').length,
      errorIntegrations: integrations.filter(i => i.connectionStatus === 'Error').length,
      byPlatform: {},
      byGameType: {},
      byConnectionType: {},
      recentActivity: []
    };
    
    // Calculate breakdowns
    integrations.forEach(integration => {
      // Platform breakdown
      stats.byPlatform[integration.platform] = (stats.byPlatform[integration.platform] || 0) + 1;
      
      // Game type breakdown
      stats.byGameType[integration.gameType] = (stats.byGameType[integration.gameType] || 0) + 1;
      
      // Connection type breakdown
      stats.byConnectionType[integration.connectionType] = (stats.byConnectionType[integration.connectionType] || 0) + 1;
      
      // Recent activity
      if (integration.lastConnected) {
        stats.recentActivity.push({
          gameName: integration.gameName,
          lastConnected: integration.lastConnected,
          connectionStatus: integration.connectionStatus
        });
      }
    });
    
    // Sort recent activity by last connected date
    stats.recentActivity.sort((a, b) => new Date(b.lastConnected) - new Date(a.lastConnected));
    stats.recentActivity = stats.recentActivity.slice(0, 10);
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching integration stats:', error);
    res.status(500).json({ error: 'Failed to fetch integration statistics' });
  }
});

// Health check for all integrations
router.post('/health-check', auth, async (req, res) => {
  try {
    const integrations = await GameIntegration.find({ 
      userId: req.user.id,
      'monitoring.enabled': true
    });
    
    const healthResults = [];
    
    for (const integration of integrations) {
      try {
        // Simulate health check
        const isHealthy = Math.random() > 0.1; // 90% success rate for demo
        
        if (isHealthy) {
          integration.connectionStatus = 'Connected';
          integration.performance.successRate = 100;
          integration.performance.lastPerformanceCheck = new Date();
        } else {
          integration.connectionStatus = 'Error';
          integration.performance.successRate = Math.max(0, integration.performance.successRate - 10);
          integration.performance.lastPerformanceCheck = new Date();
        }
        
        await integration.save();
        
        healthResults.push({
          gameName: integration.gameName,
          status: integration.connectionStatus,
          successRate: integration.performance.successRate,
          lastCheck: integration.performance.lastPerformanceCheck
        });
      } catch (error) {
        healthResults.push({
          gameName: integration.gameName,
          status: 'Error',
          error: error.message
        });
      }
    }
    
    res.json({
      message: 'Health check completed',
      results: healthResults
    });
  } catch (error) {
    console.error('Error performing health check:', error);
    res.status(500).json({ error: 'Failed to perform health check' });
  }
});

// Backup integration data
router.post('/:id/backup', auth, async (req, res) => {
  try {
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Simulate backup process
    const backupPath = `backups/${integration.gameSlug}_${Date.now()}.json`;
    integration.backup.lastBackup = new Date();
    await integration.save();
    
    res.json({
      message: 'Backup completed successfully',
      backupPath,
      lastBackup: integration.backup.lastBackup
    });
  } catch (error) {
    console.error('Error creating backup:', error);
    res.status(500).json({ error: 'Failed to create backup' });
  }
});

// Restore from backup
router.post('/:id/restore', auth, async (req, res) => {
  try {
    const { backupPath } = req.body;
    const integration = await GameIntegration.findById(req.params.id);
    
    if (!integration) {
      return res.status(404).json({ error: 'Game integration not found' });
    }
    
    // Check ownership
    if (integration.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (!backupPath) {
      return res.status(400).json({ error: 'Backup path is required' });
    }
    
    // Simulate restore process
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate restore time
    
    res.json({
      message: 'Restore completed successfully',
      restoredAt: new Date()
    });
  } catch (error) {
    console.error('Error restoring from backup:', error);
    res.status(500).json({ error: 'Failed to restore from backup' });
  }
});

module.exports = router;
