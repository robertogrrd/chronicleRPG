const express = require('express');
const router = express.Router();
const Quest = require('../models/Quest');
const auth = require('../middleware/auth');

// Get all quests for the authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, gameSystem, difficulty, genre, search } = req.query;
    
    // Build filter object
    const filter = { createdBy: req.user.id };
    if (gameSystem) filter.gameSystem = gameSystem;
    if (difficulty) filter.difficulty = difficulty;
    if (genre) filter.genre = genre;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    const quests = await Quest.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('createdBy', 'username');
    
    const total = await Quest.countDocuments(filter);
    
    res.json({
      quests,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching quests:', error);
    res.status(500).json({ error: 'Failed to fetch quests' });
  }
});

// Get public quests (for discovery)
router.get('/public', async (req, res) => {
  try {
    const { page = 1, limit = 10, gameSystem, difficulty, genre, sortBy = 'rating' } = req.query;
    
    const filter = { isPublic: true };
    if (gameSystem) filter.gameSystem = gameSystem;
    if (difficulty) filter.difficulty = difficulty;
    if (genre) filter.genre = genre;
    
    let sort = {};
    switch (sortBy) {
      case 'rating':
        sort = { 'rating.average': -1, 'rating.count': -1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      case 'popular':
        sort = { timesUsed: -1 };
        break;
      case 'complexity':
        sort = { complexity: -1 };
        break;
      default:
        sort = { createdAt: -1 };
    }
    
    const quests = await Quest.find(filter)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('createdBy', 'username')
      .select('-aiPrompt -generationSettings');
    
    const total = await Quest.countDocuments(filter);
    
    res.json({
      quests,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching public quests:', error);
    res.status(500).json({ error: 'Failed to fetch public quests' });
  }
});

// Get a specific quest by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const quest = await Quest.findById(req.params.id)
      .populate('createdBy', 'username');
    
    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }
    
    // Check if user can access this quest
    if (!quest.isPublic && quest.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(quest);
  } catch (error) {
    console.error('Error fetching quest:', error);
    res.status(500).json({ error: 'Failed to fetch quest' });
  }
});

// Create a new quest (AI-generated or manual)
router.post('/', auth, async (req, res) => {
  try {
    const {
      title,
      description,
      summary,
      gameSystem,
      difficulty,
      length,
      genre,
      partySize,
      levelRange,
      complexity,
      elements,
      themes,
      objectives,
      npcs,
      locations,
      rewards,
      aiPrompt,
      generationSettings,
      tags,
      estimatedPlayTime,
      isPublic
    } = req.body;
    
    // Validate required fields
    if (!title || !description || !gameSystem || !difficulty || !length || !genre) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const quest = new Quest({
      title,
      description,
      summary: summary || description.substring(0, 200) + '...',
      gameSystem,
      difficulty,
      length,
      genre,
      partySize: partySize || { min: 1, max: 6 },
      levelRange: levelRange || { min: 1, max: 20 },
      complexity: complexity || 5,
      elements: elements || [],
      themes: themes || [],
      objectives: objectives || [],
      npcs: npcs || [],
      locations: locations || [],
      rewards: rewards || [],
      aiPrompt: aiPrompt || 'Manual quest creation',
      generationSettings: generationSettings || { creativity: 0.7, detailLevel: 3 },
      tags: tags || [],
      estimatedPlayTime: estimatedPlayTime || { hours: 2, sessions: 1 },
      isPublic: isPublic || false,
      createdBy: req.user.id
    });
    
    await quest.save();
    
    // Populate creator info
    await quest.populate('createdBy', 'username');
    
    res.status(201).json({
      message: 'Quest created successfully',
      quest
    });
  } catch (error) {
    console.error('Error creating quest:', error);
    res.status(500).json({ error: 'Failed to create quest' });
  }
});

// Update an existing quest
router.put('/:id', auth, async (req, res) => {
  try {
    const quest = await Quest.findById(req.params.id);
    
    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }
    
    // Check ownership
    if (quest.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update allowed fields
    const allowedUpdates = [
      'title', 'description', 'summary', 'difficulty', 'length', 'genre',
      'partySize', 'levelRange', 'complexity', 'elements', 'themes',
      'objectives', 'npcs', 'locations', 'rewards', 'tags',
      'estimatedPlayTime', 'isPublic'
    ];
    
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        quest[field] = req.body[field];
      }
    });
    
    quest.updatedAt = new Date();
    await quest.save();
    
    await quest.populate('createdBy', 'username');
    
    res.json({
      message: 'Quest updated successfully',
      quest
    });
  } catch (error) {
    console.error('Error updating quest:', error);
    res.status(500).json({ error: 'Failed to update quest' });
  }
});

// Delete a quest
router.delete('/:id', auth, async (req, res) => {
  try {
    const quest = await Quest.findById(req.params.id);
    
    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }
    
    // Check ownership
    if (quest.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    await Quest.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Quest deleted successfully' });
  } catch (error) {
    console.error('Error deleting quest:', error);
    res.status(500).json({ error: 'Failed to delete quest' });
  }
});

// Toggle quest favorite status
router.patch('/:id/favorite', auth, async (req, res) => {
  try {
    const quest = await Quest.findById(req.params.id);
    
    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }
    
    // Check ownership
    if (quest.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    quest.isFavorite = !quest.isFavorite;
    await quest.save();
    
    res.json({
      message: `Quest ${quest.isFavorite ? 'added to' : 'removed from'} favorites`,
      isFavorite: quest.isFavorite
    });
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});

// Rate a quest
router.post('/:id/rate', auth, async (req, res) => {
  try {
    const { rating } = req.body;
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    const quest = await Quest.findById(req.params.id);
    
    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }
    
    // Check if user can rate this quest
    if (!quest.isPublic && quest.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Update rating
    const currentTotal = quest.rating.average * quest.rating.count;
    quest.rating.count += 1;
    quest.rating.average = (currentTotal + rating) / quest.rating.count;
    
    await quest.save();
    
    res.json({
      message: 'Rating submitted successfully',
      newAverage: quest.rating.average,
      totalRatings: quest.rating.count
    });
  } catch (error) {
    console.error('Error rating quest:', error);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});

// Mark quest as used
router.post('/:id/use', auth, async (req, res) => {
  try {
    const quest = await Quest.findById(req.params.id);
    
    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }
    
    // Check if user can use this quest
    if (!quest.isPublic && quest.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    quest.timesUsed += 1;
    quest.lastUsed = new Date();
    await quest.save();
    
    res.json({
      message: 'Quest marked as used',
      timesUsed: quest.timesUsed
    });
  } catch (error) {
    console.error('Error marking quest as used:', error);
    res.status(500).json({ error: 'Failed to mark quest as used' });
  }
});

// Get quest statistics for the user
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const stats = await Quest.aggregate([
      { $match: { createdBy: req.user.id } },
      {
        $group: {
          _id: null,
          totalQuests: { $sum: 1 },
          publicQuests: { $sum: { $cond: ['$isPublic', 1, 0] } },
          favoriteQuests: { $sum: { $cond: ['$isFavorite', 1, 0] } },
          totalUses: { $sum: '$timesUsed' },
          averageRating: { $avg: '$rating.average' },
          byGameSystem: { $push: '$gameSystem' },
          byDifficulty: { $push: '$difficulty' },
          byGenre: { $push: '$genre' }
        }
      }
    ]);
    
    if (stats.length === 0) {
      return res.json({
        totalQuests: 0,
        publicQuests: 0,
        favoriteQuests: 0,
        totalUses: 0,
        averageRating: 0,
        gameSystemBreakdown: {},
        difficultyBreakdown: {},
        genreBreakdown: {}
      });
    }
    
    const stat = stats[0];
    
    // Calculate breakdowns
    const gameSystemBreakdown = stat.byGameSystem.reduce((acc, system) => {
      acc[system] = (acc[system] || 0) + 1;
      return acc;
    }, {});
    
    const difficultyBreakdown = stat.byDifficulty.reduce((acc, diff) => {
      acc[diff] = (acc[diff] || 0) + 1;
      return acc;
    }, {});
    
    const genreBreakdown = stat.byGenre.reduce((acc, gen) => {
      acc[gen] = (acc[gen] || 0) + 1;
      return acc;
    }, {});
    
    res.json({
      totalQuests: stat.totalQuests,
      publicQuests: stat.publicQuests,
      favoriteQuests: stat.favoriteQuests,
      totalUses: stat.totalUses,
      averageRating: Math.round(stat.averageRating * 100) / 100,
      gameSystemBreakdown,
      difficultyBreakdown,
      genreBreakdown
    });
  } catch (error) {
    console.error('Error fetching quest stats:', error);
    res.status(500).json({ error: 'Failed to fetch quest statistics' });
  }
});

module.exports = router;
