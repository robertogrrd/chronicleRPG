const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const { body, validationResult } = require('express-validator');

// @route   POST /api/social/follow/:id
// @desc    Follow a user
// @access  Private
router.post('/follow/:id', auth, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ msg: 'You cannot follow yourself' });
    }

    const userToFollow = await User.findById(req.params.id);
    if (!userToFollow) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const currentUser = await User.findById(req.user.id);
    
    if (currentUser.social.following.includes(req.params.id)) {
      return res.status(400).json({ msg: 'Already following this user' });
    }

    currentUser.social.following.push(req.params.id);
    userToFollow.social.followers.push(req.user.id);

    await currentUser.save();
    await userToFollow.save();

    res.json({ msg: 'User followed successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/social/follow/:id
// @desc    Unfollow a user
// @access  Private
router.delete('/follow/:id', auth, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const userToUnfollow = await User.findById(req.params.id);

    if (!userToUnfollow) {
      return res.status(404).json({ msg: 'User not found' });
    }

    currentUser.social.following = currentUser.social.following.filter(
      id => id.toString() !== req.params.id
    );
    userToUnfollow.social.followers = userToUnfollow.social.followers.filter(
      id => id.toString() !== req.user.id
    );

    await currentUser.save();
    await userToUnfollow.save();

    res.json({ msg: 'User unfollowed successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/social/following
// @desc    Get users that current user is following
// @access  Private
router.get('/following', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('social.following', 'username avatar bio stats.totalCharacters');
    
    res.json(user.social.following);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/social/followers
// @desc    Get users following current user
// @access  Private
router.get('/followers', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('social.followers', 'username avatar bio stats.totalCharacters');
    
    res.json(user.social.followers);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/social/feed
// @desc    Get social feed (following users' activity)
// @access  Private
router.get('/feed', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { page = 1, limit = 20 } = req.query;

    // Get characters from followed users
    const followingUsers = await User.find({
      _id: { $in: user.social.following }
    }).populate({
      path: 'characters',
      select: 'name game level appearance stats build notes updatedAt',
      options: {
        sort: { updatedAt: -1 },
        limit: limit * 1,
        skip: (page - 1) * limit
      }
    });

    // Flatten and sort characters by update time
    let feedItems = [];
    followingUsers.forEach(followedUser => {
      followedUser.characters.forEach(character => {
        feedItems.push({
          type: 'character_update',
          user: {
            id: followedUser._id,
            username: followedUser.username,
            avatar: followedUser.avatar
          },
          character: character,
          timestamp: character.updatedAt
        });
      });
    });

    // Sort by timestamp and apply pagination
    feedItems.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const total = feedItems.length;
    feedItems = feedItems.slice((page - 1) * limit, page * limit);

    res.json({
      feed: feedItems,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/social/discover
// @desc    Get discovery recommendations
// @access  Public
router.get('/discover', async (req, res) => {
  try {
    const { page = 1, limit = 20, game } = req.query;
    
    let query = {};
    if (game) {
      query['characters.game'] = game;
    }

    const users = await User.find(query)
      .select('username avatar bio stats characters')
      .populate('characters', 'name game level')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ 'stats.totalCharacters': -1 });

    res.json({
      users,
      totalPages: Math.ceil(users.length / limit),
      currentPage: parseInt(page)
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/social/stats
// @desc    Get social statistics for current user
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    const stats = {
      followers: user.social.followers.length,
      following: user.social.following.length,
      reputation: user.stats?.reputation || 0,
      totalCharacters: user.stats?.totalCharacters || 0,
      lastActive: user.stats?.lastActive || new Date()
    };
    
    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
