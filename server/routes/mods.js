const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const Mod = require('../models/Mod');
const Game = require('../models/Game');
const ModProfile = require('../models/ModProfile');
const SmartInstallationEngine = require('../services/SmartInstallationEngine');
const ModRepositoryAggregator = require('../services/ModRepositoryAggregator');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/mods/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.zip', '.rar', '.7z', '.mod', '.tar.gz'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext) || ext === '.gz') {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only ZIP, RAR, 7Z, MOD, and TAR.GZ files are allowed.'));
    }
  }
});

// Initialize services
const smartInstallationEngine = new SmartInstallationEngine();
const repositoryAggregator = new ModRepositoryAggregator();

// Get all supported games
router.get('/games', async (req, res) => {
  try {
    const games = await Game.find().sort({ name: 1 });
    res.json(games);
  } catch (error) {
    console.error('Error fetching games:', error);
    res.status(500).json({ error: 'Failed to fetch games' });
  }
});

// Detect installed games
router.get('/games/detect', async (req, res) => {
  try {
    const detectedGames = await smartInstallationEngine.detectInstalledGames();
    res.json(detectedGames);
  } catch (error) {
    console.error('Error detecting games:', error);
    res.status(500).json({ error: 'Failed to detect games' });
  }
});

// Get mods for a specific game
router.get('/games/:gameId/mods', async (req, res) => {
  try {
    const { gameId } = req.params;
    const mods = await Mod.find({ game: gameId }).sort({ name: 1 });
    res.json(mods);
  } catch (error) {
    console.error('Error fetching mods:', error);
    res.status(500).json({ error: 'Failed to fetch mods' });
  }
});

// Get mod profiles for a game
router.get('/games/:gameId/profiles', async (req, res) => {
  try {
    const { gameId } = req.params;
    const profiles = await ModProfile.find({ game: gameId }).sort({ name: 1 });
    res.json(profiles);
  } catch (error) {
    console.error('Error fetching profiles:', error);
    res.status(500).json({ error: 'Failed to fetch profiles' });
  }
});

// Install mod from file
router.post('/games/install', upload.single('modFile'), async (req, res) => {
  try {
    const { gameId } = req.body;
    const options = req.body.options ? JSON.parse(req.body.options) : {};
    
    if (!req.file) {
      return res.status(400).json({ error: 'No mod file provided' });
    }

    const modSource = {
      type: 'file',
      path: req.file.path
    };

    const result = await smartInstallationEngine.installMod(modSource, gameId, options);
    res.json(result);
  } catch (error) {
    console.error('Error installing mod:', error);
    res.status(500).json({ error: error.message });
  }
});

// Install mod from repository
router.post('/games/install-from-repo', async (req, res) => {
  try {
    const { gameId, repoKey, modId, options } = req.body;
    
    const modSource = {
      type: 'repository',
      repo: repoKey,
      modId: modId
    };

    const result = await smartInstallationEngine.installMod(modSource, gameId, options);
    res.json(result);
  } catch (error) {
    console.error('Error installing mod from repository:', error);
    res.status(500).json({ error: error.message });
  }
});

// Analyze mod compatibility before installation


// Cross-repository mod search
router.get('/search', async (req, res) => {
  try {
    const { q: query, game: gameSlug, page = 1, limit = 20 } = req.query;
    
    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const searchResults = await repositoryAggregator.searchMods(query, gameSlug, {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json(searchResults);
  } catch (error) {
    console.error('Error searching mods:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get trending mods
router.get('/trending', async (req, res) => {
  try {
    const { game: gameSlug, timeRange = 'week' } = req.query;
    
    const trendingMods = await repositoryAggregator.getTrendingMods(gameSlug, timeRange);
    res.json(trendingMods);
  } catch (error) {
    console.error('Error fetching trending mods:', error);
    res.status(500).json({ error: error.message });
  }
});



// Get installation queue status
router.get('/installation-queue', async (req, res) => {
  try {
    const queue = await smartInstallationEngine.getInstallationQueue();
    res.json(queue);
  } catch (error) {
    console.error('Error fetching installation queue:', error);
    res.status(500).json({ error: error.message });
  }
});

// Control installation queue
router.post('/installation-queue/:action', async (req, res) => {
  try {
    const { action } = req.params;
    const { installationId } = req.body;
    
    let result;
    switch (action) {
      case 'start':
        result = await smartInstallationEngine.startInstallation(installationId);
        break;
      case 'pause':
        result = await smartInstallationEngine.pauseInstallation(installationId);
        break;
      case 'cancel':
        result = await smartInstallationEngine.cancelInstallation(installationId);
        break;
      case 'prioritize':
        result = await smartInstallationEngine.setInstallationPriority(installationId, req.body.priority);
        break;
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error controlling installation queue:', error);
    res.status(500).json({ error: error.message });
  }
});

// Toggle mod enable/disable
router.patch('/mods/:modId/toggle', async (req, res) => {
  try {
    const { modId } = req.params;
    const { enabled } = req.body;
    
    const mod = await Mod.findByIdAndUpdate(
      modId, 
      { isEnabled: enabled }, 
      { new: true }
    );
    
    if (!mod) {
      return res.status(404).json({ error: 'Mod not found' });
    }
    
    res.json(mod);
  } catch (error) {
    console.error('Error toggling mod:', error);
    res.status(500).json({ error: 'Failed to toggle mod' });
  }
});

// Create mod profile
router.post('/games/:gameId/profiles', async (req, res) => {
  try {
    const { gameId } = req.params;
    const { name, description, mods } = req.body;
    
    const profile = new ModProfile({
      name,
      description,
      game: gameId,
      mods: mods || [],
      isActive: false
    });
    
    await profile.save();
    res.status(201).json(profile);
  } catch (error) {
    console.error('Error creating profile:', error);
    res.status(500).json({ error: 'Failed to create profile' });
  }
});

// Switch to a mod profile
router.post('/profiles/:profileId/switch', async (req, res) => {
  try {
    const { profileId } = req.params;
    
    // Deactivate all profiles for this game
    const profile = await ModProfile.findById(profileId);
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    
    await ModProfile.updateMany(
      { game: profile.game },
      { isActive: false }
    );
    
    // Activate the selected profile
    profile.isActive = true;
    await profile.save();
    
    // Apply the profile's mod configuration
    await smartInstallationEngine.applyModProfile(profileId);
    
    res.json(profile);
  } catch (error) {
    console.error('Error switching profile:', error);
    res.status(500).json({ error: 'Failed to switch profile' });
  }
});

// Backup mod configuration
router.post('/games/:gameId/backup', async (req, res) => {
  try {
    const { gameId } = req.params;
    const { name, description } = req.body;
    
    const backup = await smartInstallationEngine.createModBackup(gameId, { name, description });
    res.json(backup);
  } catch (error) {
    console.error('Error creating backup:', error);
    res.status(500).json({ error: error.message });
  }
});

// Restore from backup
router.post('/games/:gameId/restore', async (req, res) => {
  try {
    const { gameId } = req.params;
    const { backupId } = req.body;
    
    const result = await smartInstallationEngine.restoreFromBackup(gameId, backupId);
    res.json(result);
  } catch (error) {
    console.error('Error restoring backup:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get mod statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await Mod.aggregate([
      {
        $group: {
          _id: '$game',
          totalMods: { $sum: 1 },
          enabledMods: { $sum: { $cond: ['$isEnabled', 1, 0] } },
          totalSize: { $sum: '$fileSize' || 0 }
        }
      }
    ]);
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching mod stats:', error);
    res.status(500).json({ error: 'Failed to fetch mod statistics' });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    services: {
      smartInstallation: 'running',
      repositoryAggregator: 'running'
    }
  });
});









module.exports = router;

