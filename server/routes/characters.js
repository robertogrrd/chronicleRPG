const express = require('express');
const { body, validationResult } = require('express-validator');
const Character = require('../models/Character');
const User = require('../models/User');
const CharacterOptimizer = require('../services/CharacterOptimizer');
const auth = require('../middleware/auth');
const {
  characterValidation,
  objectIdValidation,
  paginationValidation,
  searchValidation,
  generalLimiter,
  sanitizeInput,
  securityHeaders,
  handleValidationErrors
} = require('../utils/validation');

const router = express.Router();

// Apply security middleware to all routes
router.use(securityHeaders);
router.use(sanitizeInput);
router.use(generalLimiter);

// @route   POST /api/characters
// @desc    Create a new character
// @access  Private
router.post('/', 
  auth,
  [
    characterValidation.name(),
    body('game.name')
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Game name is required and must be under 100 characters'),
    body('game.system')
      .optional()
      .isIn(['D&D 5e', 'Pathfinder', 'Skyrim', 'Witcher 3', 'Mass Effect', 'Dragon Age', 'Fallout', 'Cyberpunk 2077', 'Baldur\'s Gate', 'Custom'])
      .withMessage('Invalid game system'),
    body('game.platform')
      .optional()
      .isIn(['PC', 'PS4', 'PS5', 'Xbox One', 'Xbox Series X', 'Switch', 'Mobile', 'Tabletop'])
      .withMessage('Invalid platform'),
    characterValidation.level(),
    characterValidation.stats(),
    body('appearance.race')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('Race must be under 50 characters'),
    body('appearance.class')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('Class must be under 50 characters'),
    body('appearance.description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must be under 1000 characters'),
    body('notes.backstory')
      .optional()
      .trim()
      .isLength({ max: 5000 })
      .withMessage('Backstory must be under 5000 characters'),
    body('notes.personality')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Personality must be under 1000 characters'),
    body('tags')
      .optional()
      .isArray({ max: 10 })
      .withMessage('Maximum 10 tags allowed'),
    body('tags.*')
      .optional()
      .trim()
      .isLength({ min: 1, max: 30 })
      .withMessage('Tags must be between 1 and 30 characters'),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      // Check user's character limit (prevent spam)
      const characterCount = await Character.countDocuments({ owner: req.user.id });
      if (characterCount >= 50) {
        return res.status(429).json({ 
          error: 'Character limit reached',
          message: 'Maximum 50 characters per user'
        });
      }

      const character = new Character({
        ...req.body,
        owner: req.user.id
      });

      await character.save();

      // Update user stats
      await User.findByIdAndUpdate(req.user.id, {
        $inc: { 'stats.charactersCreated': 1 }
      });

      res.status(201).json({
        message: 'Character created successfully',
        character
      });

    } catch (error) {
      console.error('Create character error:', error);
      
      if (error.code === 11000) {
        return res.status(409).json({ 
          error: 'Duplicate character',
          message: 'A character with this name already exists'
        });
      }
      
      res.status(500).json({ error: 'Server error creating character' });
    }
  }
);

// @route   GET /api/characters
// @desc    Get user's characters with optional filtering
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { game, system, tags, isPublic } = req.query;
    const filter = { owner: req.user.id };

    if (game) filter['game.name'] = new RegExp(game, 'i');
    if (system) filter['game.system'] = system;
    if (tags) filter.tags = { $in: tags.split(',') };
    if (isPublic !== undefined) filter.isPublic = isPublic === 'true';

    const characters = await Character.find(filter)
      .sort({ createdAt: -1 })
      .populate('owner', 'username avatar');

    res.json(characters);
  } catch (error) {
    console.error('Get characters error:', error);
    res.status(500).json({ error: 'Server error getting characters' });
  }
});

// @route   GET /api/characters/public
// @desc    Get public characters from all users
// @access  Public
router.get('/public', async (req, res) => {
  try {
    const { game, system, tags, sort = 'rating' } = req.query;
    const filter = { isPublic: true };

    if (game) filter['game.name'] = new RegExp(game, 'i');
    if (system) filter['game.system'] = system;
    if (tags) filter.tags = { $in: tags.split(',') }

    let sortOption = {};
    switch (sort) {
      case 'rating':
        sortOption = { 'rating.average': -1 };
        break;
      case 'recent':
        sortOption = { createdAt: -1 };
        break;
      case 'level':
        sortOption = { 'appearance.level': -1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    const characters = await Character.find(filter)
      .sort(sortOption)
      .limit(20)
      .populate('owner', 'username avatar');

    res.json(characters);
  } catch (error) {
    console.error('Get public characters error:', error);
    res.status(500).json({ error: 'Server error getting public characters' });
  }
});

// @route   GET /api/characters/:id
// @desc    Get character by ID
// @access  Private (if owned) or Public (if public)
router.get('/:id', async (req, res) => {
  try {
    const character = await Character.findById(req.params.id)
      .populate('owner', 'username avatar bio rpgPreferences');

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    // Check if user can access this character
    if (!character.isPublic && character.owner._id.toString() !== req.user?.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(character);
  } catch (error) {
    console.error('Get character error:', error);
    res.status(500).json({ error: 'Server error getting character' });
  }
});

// @route   PUT /api/characters/:id
// @desc    Update character
// @access  Private (owner only)
router.put('/:id', [auth], async (req, res) => {
  try {
    const character = await Character.findById(req.params.id);

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    // Check ownership
    if (character.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this character' });
    }

    // Update character
    const updatedCharacter = await Character.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.json(updatedCharacter);
  } catch (error) {
    console.error('Update character error:', error);
    res.status(500).json({ error: 'Server error updating character' });
  }
});

// @route   DELETE /api/characters/:id
// @desc    Delete character
// @access  Private (owner only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const character = await Character.findById(req.params.id);

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    // Check ownership
    if (character.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this character' });
    }

    await Character.findByIdAndDelete(req.params.id);

    // Update user stats
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { 'stats.charactersCreated': -1 }
    });

    res.json({ message: 'Character deleted successfully' });
  } catch (error) {
    console.error('Delete character error:', error);
    res.status(500).json({ error: 'Server error deleting character' });
  }
});

// @route   POST /api/characters/:id/rate
// @desc    Rate a public character
// @access  Private
router.post('/:id/rate', [
  auth,
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rating } = req.body;
    const character = await Character.findById(req.params.id);

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    if (!character.isPublic) {
      return res.status(400).json({ error: 'Cannot rate private characters' });
    }

    if (character.owner.toString() === req.user.id) {
      return res.status(400).json({ error: 'Cannot rate your own character' });
    }

    // Update rating (simplified - in production you'd want to track individual ratings)
    const currentTotal = character.rating.average * character.rating.count;
    const newCount = character.rating.count + 1;
    const newAverage = (currentTotal + rating) / newCount;

    character.rating = {
      average: Math.round(newAverage * 10) / 10,
      count: newCount
    };

    await character.save();
    res.json(character.rating);
  } catch (error) {
    console.error('Rate character error:', error);
    res.status(500).json({ error: 'Server error rating character' });
  }
});

// @route   GET /api/characters/:id/build-analysis
// @desc    Get character build analysis and recommendations
// @access  Private (owner only)
router.get('/:id/build-analysis', auth, async (req, res) => {
  try {
    const character = await Character.findById(req.params.id);

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    if (character.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to view this analysis' });
    }

    // Basic build analysis
    const analysis = {
      powerLevel: character.powerLevel,
      totalSkillPoints: character.totalSkillPoints,
      statBalance: analyzeStatBalance(character.stats.primary),
      buildStrengths: analyzeBuildStrengths(character),
      recommendations: generateBuildRecommendations(character)
    };

    res.json(analysis);
  } catch (error) {
    console.error('Build analysis error:', error);
    res.status(500).json({ error: 'Server error analyzing build' });
  }
});

// Helper functions for build analysis
function analyzeStatBalance(stats) {
  const values = Object.values(stats);
  const average = values.reduce((sum, stat) => sum + stat, 0) / values.length;
  const variance = values.reduce((sum, stat) => sum + Math.pow(stat - average, 2), 0) / values.length;
  
  return {
    average,
    variance,
    balance: variance < 10 ? 'Balanced' : variance < 25 ? 'Moderate' : 'Specialized'
  };
}

function analyzeBuildStrengths(character) {
  const strengths = [];
  
  if (character.stats.primary.strength > 15) strengths.push('Physical Combat');
  if (character.stats.primary.dexterity > 15) strengths.push('Agility & Stealth');
  if (character.stats.primary.intelligence > 15) strengths.push('Magic & Knowledge');
  if (character.stats.primary.charisma > 15) strengths.push('Social & Leadership');
  
  return strengths;
}

function generateBuildRecommendations(character) {
  const recommendations = [];
  
  if (character.stats.primary.strength < 8) {
    recommendations.push('Consider increasing Strength for better combat effectiveness');
  }
  
  if (character.build.skills.length < 5) {
    recommendations.push('Diversify your skill set for more tactical options');
  }
  
  if (character.stats.derived.health < 15) {
    recommendations.push('Focus on Constitution or defensive equipment for survivability');
  }
  
  return recommendations;
}

// Initialize Character Optimizer
const characterOptimizer = new CharacterOptimizer();

// @route   POST /api/characters/optimize
// @desc    Create an AI-optimized character build
// @access  Public (for now, can be made private later)
router.post('/optimize', async (req, res) => {
  try {
    const { description, gameType, gameName, userId } = req.body;

    if (!description || !gameType || !gameName) {
      return res.status(400).json({
        error: 'Missing required fields: description, gameType, and gameName are required'
      });
    }

    console.log(`🚀 Character Build Optimization Request: ${gameName} (${gameType})`);
    console.log(`📝 Description: ${description}`);

    // Create the optimized build using AI
    const buildResult = await characterOptimizer.optimizeCharacterBuild(description, gameType, gameName, userId);

    res.json({
      success: true,
      message: 'Character build optimized successfully!',
      build: buildResult
    });

  } catch (error) {
    console.error('❌ Character Build Optimization Error:', error);
    res.status(500).json({
      error: 'Failed to optimize character build',
      details: error.message
    });
  }
});

// @route   GET /api/characters/optimize/suggestions
// @desc    Get character build optimization suggestions
// @access  Public
router.get('/optimize/suggestions', async (req, res) => {
  try {
    const suggestions = [
      {
        category: 'Tank Builds',
        examples: [
          'A defensive tank that can absorb massive damage and protect the team',
          'A paladin tank with healing abilities and strong defensive auras',
          'A warrior tank focused on crowd control and battlefield management'
        ]
      },
      {
        category: 'DPS Builds',
        examples: [
          'A glass cannon mage that deals massive damage but is fragile',
          'A dual-wielding rogue with high critical strike chance',
          'A berserker warrior that gains power as health decreases'
        ]
      },
      {
        category: 'Support Builds',
        examples: [
          'A healer that can keep the team alive in any situation',
          'A buffer that enhances team performance with various auras',
          'A utility support that provides crowd control and debuffs'
        ]
      },
      {
        category: 'Hybrid Builds',
        examples: [
          'A battle mage that combines melee combat with magic',
          'A paladin that can both tank and heal effectively',
          'A ranger that excels at both ranged and melee combat'
        ]
      },
      {
        category: 'Stealth Builds',
        examples: [
          'An assassin that can eliminate targets silently',
          'A scout that provides reconnaissance and support',
          'A shadow mage that uses stealth and illusion magic'
        ]
      }
    ];

    res.json(suggestions);
  } catch (error) {
    console.error('Error fetching optimization suggestions:', error);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// @route   GET /api/characters/optimize/game-types
// @desc    Get supported game types and games
// @access  Public
router.get('/optimize/game-types', async (req, res) => {
  try {
    res.json(characterOptimizer.supportedGameTypes);
  } catch (error) {
    console.error('Error fetching game types:', error);
    res.status(500).json({ error: 'Failed to fetch game types' });
  }
});

module.exports = router;
