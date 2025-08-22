const express = require('express');
const router = express.Router();
const CharacterAnalytics = require('../models/CharacterAnalytics');
const Character = require('../models/Character');
const auth = require('../middleware/auth');

// Get analytics for a specific character
router.get('/character/:characterId', auth, async (req, res) => {
  try {
    const { characterId } = req.params;
    
    // Verify character ownership
    const character = await Character.findById(characterId);
    if (!character || character.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    let analytics = await CharacterAnalytics.findOne({ 
      characterId, 
      userId: req.user.id 
    });
    
    if (!analytics) {
      // Create default analytics if none exist
      analytics = new CharacterAnalytics({
        characterId,
        userId: req.user.id,
        performanceMetrics: {
          combat: { score: 50, breakdown: { damageOutput: 50, survivability: 50, tacticalAwareness: 50, resourceManagement: 50 } },
          social: { score: 50, breakdown: { persuasion: 50, deception: 50, intimidation: 50, insight: 50 } },
          exploration: { score: 50, breakdown: { perception: 50, investigation: 50, survival: 50, navigation: 50 } },
          utility: { score: 50, breakdown: { crafting: 50, healing: 50, buffing: 50, utility: 50 } }
        }
      });
      analytics.calculateOverallScore();
      await analytics.save();
    }
    
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching character analytics:', error);
    res.status(500).json({ error: 'Failed to fetch character analytics' });
  }
});

// Get analytics overview for all user characters
router.get('/overview', auth, async (req, res) => {
  try {
    const characters = await Character.find({ userId: req.user.id });
    const characterIds = characters.map(c => c._id);
    
    const analytics = await CharacterAnalytics.find({ 
      characterId: { $in: characterIds },
      userId: req.user.id 
    });
    
    // Calculate overall stats
    const totalCharacters = characters.length;
    const totalAnalytics = analytics.length;
    
    if (totalAnalytics === 0) {
      return res.json({
        totalCharacters,
        totalAnalytics,
        averageOverallScore: 0,
        topPerformers: [],
        recentActivity: [],
        recommendations: []
      });
    }
    
    const averageOverallScore = Math.round(
      analytics.reduce((sum, a) => sum + a.overallScore, 0) / totalAnalytics
    );
    
    // Get top performers
    const topPerformers = analytics
      .sort((a, b) => b.overallScore - a.overallScore)
      .slice(0, 5)
      .map(a => ({
        characterId: a.characterId,
        overallScore: a.overallScore,
        lastAnalysis: a.lastAnalysis
      }));
    
    // Get recent activity
    const recentActivity = analytics
      .filter(a => a.lastAnalysis)
      .sort((a, b) => new Date(b.lastAnalysis) - new Date(a.lastAnalysis))
      .slice(0, 10)
      .map(a => ({
        characterId: a.characterId,
        lastAnalysis: a.lastAnalysis,
        overallScore: a.overallScore
      }));
    
    // Generate recommendations
    const recommendations = generateRecommendations(analytics);
    
    res.json({
      totalCharacters,
      totalAnalytics,
      averageOverallScore,
      topPerformers,
      recentActivity,
      recommendations
    });
  } catch (error) {
    console.error('Error fetching analytics overview:', error);
    res.status(500).json({ error: 'Failed to fetch analytics overview' });
  }
});

// Update character performance metrics
router.put('/character/:characterId/performance', auth, async (req, res) => {
  try {
    const { characterId } = req.params;
    const { performanceMetrics, sessionData, notes } = req.body;
    
    // Verify character ownership
    const character = await Character.findById(characterId);
    if (!character || character.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    let analytics = await CharacterAnalytics.findOne({ 
      characterId, 
      userId: req.user.id 
    });
    
    if (!analytics) {
      analytics = new CharacterAnalytics({
        characterId,
        userId: req.user.id
      });
    }
    
    // Update performance metrics if provided
    if (performanceMetrics) {
      if (performanceMetrics.combat) {
        analytics.performanceMetrics.combat = {
          ...analytics.performanceMetrics.combat,
          ...performanceMetrics.combat,
          lastUpdated: new Date()
        };
      }
      if (performanceMetrics.social) {
        analytics.performanceMetrics.social = {
          ...analytics.performanceMetrics.social,
          ...performanceMetrics.social,
          lastUpdated: new Date()
        };
      }
      if (performanceMetrics.exploration) {
        analytics.performanceMetrics.exploration = {
          ...analytics.performanceMetrics.exploration,
          ...performanceMetrics.exploration,
          lastUpdated: new Date()
        };
      }
      if (performanceMetrics.utility) {
        analytics.performanceMetrics.utility = {
          ...analytics.performanceMetrics.utility,
          ...performanceMetrics.utility,
          lastUpdated: new Date()
        };
      }
    }
    
    // Add session data if provided
    if (sessionData) {
      analytics.sessions.push({
        date: new Date(),
        duration: sessionData.duration || 0,
        achievements: sessionData.achievements || [],
        challenges: sessionData.challenges || [],
        performance: sessionData.performance || 'Good',
        notes: notes || ''
      });
    }
    
    // Add performance history entry
    const historyEntry = {
      date: new Date(),
      overallScore: analytics.overallScore,
      combatScore: analytics.performanceMetrics.combat.score,
      socialScore: analytics.performanceMetrics.social.score,
      explorationScore: analytics.performanceMetrics.exploration.score,
      utilityScore: analytics.performanceMetrics.utility.score,
      notes: notes || ''
    };
    
    analytics.addPerformanceEntry(historyEntry);
    analytics.lastAnalysis = new Date();
    
    await analytics.save();
    
    res.json({
      message: 'Performance metrics updated successfully',
      analytics
    });
  } catch (error) {
    console.error('Error updating performance metrics:', error);
    res.status(500).json({ error: 'Failed to update performance metrics' });
  }
});

// Add session data
router.post('/character/:characterId/session', auth, async (req, res) => {
  try {
    const { characterId } = req.params;
    const { duration, achievements, challenges, performance, notes } = req.body;
    
    // Verify character ownership
    const character = await Character.findById(characterId);
    if (!character || character.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    let analytics = await CharacterAnalytics.findOne({ 
      characterId, 
      userId: req.user.id 
    });
    
    if (!analytics) {
      analytics = new CharacterAnalytics({
        characterId,
        userId: req.user.id
      });
    }
    
    // Add session
    analytics.sessions.push({
      date: new Date(),
      duration: duration || 0,
      achievements: achievements || [],
      challenges: challenges || [],
      performance: performance || 'Good',
      notes: notes || ''
    });
    
    await analytics.save();
    
    res.json({
      message: 'Session data added successfully',
      session: analytics.sessions[analytics.sessions.length - 1]
    });
  } catch (error) {
    console.error('Error adding session data:', error);
    res.status(500).json({ error: 'Failed to add session data' });
  }
});

// Update combat statistics
router.put('/character/:characterId/combat', auth, async (req, res) => {
  try {
    const { characterId } = req.params;
    const { battleResult, damageDealt, damageTaken, criticalHits, criticalMisses, healingProvided, statusEffectsApplied } = req.body;
    
    // Verify character ownership
    const character = await Character.findById(characterId);
    if (!character || character.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    let analytics = await CharacterAnalytics.findOne({ 
      characterId, 
      userId: req.user.id 
    });
    
    if (!analytics) {
      analytics = new CharacterAnalytics({
        characterId,
        userId: req.user.id
      });
    }
    
    // Update combat stats
    analytics.combatStats.totalBattles += 1;
    if (battleResult === 'victory') {
      analytics.combatStats.victories += 1;
    } else if (battleResult === 'defeat') {
      analytics.combatStats.defeats += 1;
    }
    
    if (damageDealt) {
      const totalDamage = analytics.combatStats.averageDamageDealt * (analytics.combatStats.totalBattles - 1) + damageDealt;
      analytics.combatStats.averageDamageDealt = Math.round(totalDamage / analytics.combatStats.totalBattles);
    }
    
    if (damageTaken) {
      const totalDamage = analytics.combatStats.averageDamageTaken * (analytics.combatStats.totalBattles - 1) + damageTaken;
      analytics.combatStats.averageDamageTaken = Math.round(totalDamage / analytics.combatStats.totalBattles);
    }
    
    if (criticalHits) analytics.combatStats.criticalHits += criticalHits;
    if (criticalMisses) analytics.combatStats.criticalMisses += criticalMisses;
    if (healingProvided) analytics.combatStats.healingProvided += healingProvided;
    if (statusEffectsApplied) analytics.combatStats.statusEffectsApplied += statusEffectsApplied;
    
    await analytics.save();
    
    res.json({
      message: 'Combat statistics updated successfully',
      combatStats: analytics.combatStats
    });
  } catch (error) {
    console.error('Error updating combat statistics:', error);
    res.status(500).json({ error: 'Failed to update combat statistics' });
  }
});

// Get character comparison data
router.get('/character/:characterId/compare', auth, async (req, res) => {
  try {
    const { characterId } = req.params;
    const { compareWith } = req.query; // Array of character IDs to compare with
    
    // Verify character ownership
    const character = await Character.findById(characterId);
    if (!character || character.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    const currentAnalytics = await CharacterAnalytics.findOne({ 
      characterId, 
      userId: req.user.id 
    });
    
    if (!currentAnalytics) {
      return res.status(404).json({ error: 'Analytics not found for current character' });
    }
    
    let comparisonData = [];
    
    if (compareWith && compareWith.length > 0) {
      const compareAnalytics = await CharacterAnalytics.find({
        characterId: { $in: compareWith },
        userId: req.user.id
      });
      
      comparisonData = compareAnalytics.map(analytics => ({
        characterId: analytics.characterId,
        overallScore: analytics.overallScore,
        performanceMetrics: analytics.performanceMetrics,
        lastAnalysis: analytics.lastAnalysis
      }));
    }
    
    // Calculate percentile rankings
    const allUserAnalytics = await CharacterAnalytics.find({ userId: req.user.id });
    const overallScores = allUserAnalytics.map(a => a.overallScore).sort((a, b) => a - b);
    const currentRank = overallScores.findIndex(score => score >= currentAnalytics.overallScore) + 1;
    const percentileRank = Math.round((currentRank / overallScores.length) * 100);
    
    res.json({
      currentCharacter: {
        characterId: currentAnalytics.characterId,
        overallScore: currentAnalytics.overallScore,
        performanceMetrics: currentAnalytics.performanceMetrics,
        percentileRank
      },
      comparisonData,
      totalCharacters: allUserAnalytics.length
    });
  } catch (error) {
    console.error('Error fetching comparison data:', error);
    res.status(500).json({ error: 'Failed to fetch comparison data' });
  }
});

// Generate AI recommendations
router.post('/character/:characterId/recommendations', auth, async (req, res) => {
  try {
    const { characterId } = req.params;
    
    // Verify character ownership
    const character = await Character.findById(characterId);
    if (!character || character.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Character not found' });
    }
    
    let analytics = await CharacterAnalytics.findOne({ 
      characterId, 
      userId: req.user.id 
    });
    
    if (!analytics) {
      return res.status(404).json({ error: 'Analytics not found for character' });
    }
    
    // Generate recommendations based on current performance
    const recommendations = generateCharacterRecommendations(analytics, character);
    
    // Add recommendations to analytics
    analytics.recommendations = recommendations;
    await analytics.save();
    
    res.json({
      message: 'Recommendations generated successfully',
      recommendations
    });
  } catch (error) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// Helper function to generate recommendations
function generateRecommendations(analytics) {
  const recommendations = [];
  
  // Find characters with low scores
  const lowPerformers = analytics.filter(a => a.overallScore < 60);
  
  lowPerformers.forEach(analytics => {
    if (analytics.performanceMetrics.combat.score < 50) {
      recommendations.push({
        category: 'Combat',
        priority: 'High',
        description: `Improve combat performance for character ${analytics.characterId}`,
        suggestedActions: ['Practice combat mechanics', 'Review character build', 'Study enemy patterns'],
        expectedImprovement: 'Increase combat score by 15-20 points'
      });
    }
    
    if (analytics.performanceMetrics.social.score < 50) {
      recommendations.push({
        category: 'Social',
        priority: 'Medium',
        description: `Enhance social interaction skills for character ${analytics.characterId}`,
        suggestedActions: ['Engage in more dialogue', 'Practice persuasion checks', 'Build relationships with NPCs'],
        expectedImprovement: 'Increase social score by 10-15 points'
      });
    }
  });
  
  return recommendations.slice(0, 5); // Return top 5 recommendations
}

// Helper function to generate character-specific recommendations
function generateCharacterRecommendations(analytics, character) {
  const recommendations = [];
  
  // Combat recommendations
  if (analytics.performanceMetrics.combat.score < 60) {
    recommendations.push({
      category: 'Combat',
      priority: 'High',
      description: 'Combat performance needs improvement',
      suggestedActions: [
        'Review character build and optimize for combat',
        'Practice tactical positioning and movement',
        'Learn enemy weaknesses and exploit them',
        'Improve resource management during battles'
      ],
      expectedImprovement: 'Increase combat score by 15-20 points'
    });
  }
  
  // Social recommendations
  if (analytics.performanceMetrics.social.score < 60) {
    recommendations.push({
      category: 'Social',
      priority: 'Medium',
      description: 'Social interaction skills could be enhanced',
      suggestedActions: [
        'Engage in more dialogue with NPCs',
        'Practice persuasion and deception checks',
        'Build relationships with key characters',
        'Participate in social encounters'
      ],
      expectedImprovement: 'Increase social score by 10-15 points'
    });
  }
  
  // Exploration recommendations
  if (analytics.performanceMetrics.exploration.score < 60) {
    recommendations.push({
      category: 'Exploration',
      priority: 'Medium',
      description: 'Exploration capabilities need development',
      suggestedActions: [
        'Search areas more thoroughly',
        'Investigate suspicious objects and locations',
        'Use perception and investigation skills',
        'Explore hidden areas and secrets'
      ],
      expectedImprovement: 'Increase exploration score by 10-15 points'
    });
  }
  
  // Utility recommendations
  if (analytics.performanceMetrics.utility.score < 60) {
    recommendations.push({
      category: 'Utility',
      priority: 'Low',
      description: 'Utility and support functions could be improved',
      suggestedActions: [
        'Practice crafting and item creation',
        'Learn healing and buffing spells',
        'Develop utility-focused abilities',
        'Support party members with buffs and healing'
      ],
      expectedImprovement: 'Increase utility score by 10-15 points'
    });
  }
  
  return recommendations;
}

module.exports = router;
