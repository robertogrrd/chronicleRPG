const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   GET /api/journal/entries
// @desc    Get user's journal entries
// @access  Private
router.get('/entries', auth, async (req, res) => {
  try {
    // For MVP, we'll return a simple structure
    // In the future, this will be a proper Journal model
    const mockEntries = [
      {
        id: 1,
        title: 'First Adventure',
        content: 'Started my journey in the mystical lands...',
        game: 'D&D 5e',
        character: 'Thorin Stonefist',
        tags: ['adventure', 'first-session'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    res.json(mockEntries);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/journal/entries
// @desc    Create a new journal entry
// @access  Private
router.post('/entries', [
  auth,
  [
    body('title', 'Title is required').not().isEmpty(),
    body('content', 'Content is required').not().isEmpty(),
    body('game', 'Game is required').not().isEmpty(),
    body('character', 'Character name is required').not().isEmpty()
  ]
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, content, game, character, tags = [] } = req.body;

  try {
    // For MVP, we'll return a mock response
    // In the future, this will save to a Journal model
    const newEntry = {
      id: Date.now(),
      title,
      content,
      game,
      character,
      tags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    res.json(newEntry);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/journal/entries/:id
// @desc    Update a journal entry
// @access  Private
router.put('/entries/:id', [
  auth,
  [
    body('title', 'Title is required').not().isEmpty(),
    body('content', 'Content is required').not().isEmpty()
  ]
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, content, tags } = req.body;

  try {
    // For MVP, we'll return a mock response
    // In the future, this will update a Journal model
    const updatedEntry = {
      id: parseInt(req.params.id),
      title,
      content,
      tags: tags || [],
      updatedAt: new Date().toISOString()
    };

    res.json(updatedEntry);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/journal/entries/:id
// @desc    Delete a journal entry
// @access  Private
router.delete('/entries/:id', auth, async (req, res) => {
  try {
    // For MVP, we'll return a success response
    // In the future, this will delete from a Journal model
    res.json({ msg: 'Journal entry deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/journal/stats
// @desc    Get user's journal statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    // For MVP, we'll return mock stats
    // In the future, this will calculate from Journal model
    const stats = {
      totalEntries: 1,
      totalWords: 25,
      gamesPlayed: ['D&D 5e'],
      charactersUsed: ['Thorin Stonefist'],
      averageEntryLength: 25,
      lastEntryDate: new Date().toISOString()
    };

    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/journal/search
// @desc    Search journal entries
// @access  Private
router.get('/search', auth, async (req, res) => {
  try {
    const { q, game, character, tags } = req.query;
    
    // For MVP, we'll return mock search results
    // In the future, this will search the Journal model
    const searchResults = [];
    
    if (q || game || character || tags) {
      searchResults.push({
        id: 1,
        title: 'First Adventure',
        content: 'Started my journey in the mystical lands...',
        game: 'D&D 5e',
        character: 'Thorin Stonefist',
        tags: ['adventure', 'first-session'],
        createdAt: new Date().toISOString()
      });
    }

    res.json(searchResults);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
