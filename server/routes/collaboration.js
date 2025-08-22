const express = require('express');
const router = express.Router();
const RealTimeCollaboration = require('../services/RealTimeCollaboration');
const CollaborativeSessionManager = require('../services/CollaborativeSessionManager');

// Initialize services
const sessionManager = new CollaborativeSessionManager();
const realTimeService = new RealTimeCollaboration();

// Phase 2B: Enhanced Collaboration Features

// 1. Real-time Chat & Communication
router.post('/chat/:sessionId/message', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { message, userId, messageType = 'text' } = req.body;

    if (!message || !userId) {
      return res.status(400).json({ error: 'Message and userId are required' });
    }

    const chatMessage = {
      id: Date.now(),
      sessionId,
      userId,
      message,
      messageType,
      timestamp: new Date(),
      metadata: {
        isEdited: false,
        isDeleted: false,
        reactions: [],
        replies: []
      }
    };

    // Broadcast to all session participants
    realTimeService.broadcastToSession(sessionId, {
      type: 'chat_message',
      data: chatMessage
    });

    res.json({ success: true, message: chatMessage });
  } catch (error) {
    console.error('Error sending chat message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

router.get('/chat/:sessionId/messages', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Get chat history for session
    const messages = await sessionManager.getChatHistory(sessionId, parseInt(limit), parseInt(offset));
    
    res.json({ success: true, messages });
  } catch (error) {
    console.error('Error fetching chat messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// 2. Collaborative Character Building
router.post('/sessions/:sessionId/builds', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { buildData, userId } = req.body;

    if (!buildData || !userId) {
      return res.status(400).json({ error: 'Build data and userId are required' });
    }

    const collaborativeBuild = await sessionManager.createCollaborativeBuild(sessionId, userId, buildData);

    // Broadcast build update to all participants
    realTimeService.broadcastToSession(sessionId, {
      type: 'build_updated',
      data: collaborativeBuild
    });

    res.json({ success: true, build: collaborativeBuild });
  } catch (error) {
    console.error('Error creating collaborative build:', error);
    res.status(500).json({ error: 'Failed to create build' });
  }
});

router.put('/sessions/:sessionId/builds/:buildId', async (req, res) => {
  try {
    const { sessionId, buildId } = req.params;
    const { updates, userId } = req.body;

    const updatedBuild = await sessionManager.updateCollaborativeBuild(sessionId, buildId, userId, updates);

    // Broadcast build update
    realTimeService.broadcastToSession(sessionId, {
      type: 'build_updated',
      data: updatedBuild
    });

    res.json({ success: true, build: updatedBuild });
  } catch (error) {
    console.error('Error updating collaborative build:', error);
    res.status(500).json({ error: 'Failed to update build' });
  }
});

router.get('/sessions/:sessionId/builds', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const builds = await sessionManager.getSessionBuilds(sessionId);
    
    res.json({ success: true, builds });
  } catch (error) {
    console.error('Error fetching session builds:', error);
    res.status(500).json({ error: 'Failed to fetch builds' });
  }
});

// 3. Enhanced Session Templates & Presets
router.get('/templates/enhanced', async (req, res) => {
  try {
    const enhancedTemplates = [
      {
        id: 'dnd5e_advanced',
        name: 'D&D 5e Advanced Campaign',
        description: 'Full-featured D&D 5e campaign with advanced tools',
        category: 'Tabletop RPG',
        minParticipants: 3,
        maxParticipants: 8,
        defaultFeatures: [
          'Real-time Chat',
          'Collaborative Building',
          'Voice Chat',
          'Screen Sharing',
          'File Sharing',
          'Vote System',
          'Timer',
          'Notes',
          'Character Sheets',
          'Dice Rolling',
          'Initiative Tracker',
          'Map Sharing'
        ],
        settings: {
          gameSystem: 'D&D 5e',
          characterCreation: true,
          combatTracker: true,
          spellDatabase: true,
          monsterManual: true
        }
      },
      {
        id: 'cyberpunk2077_enhanced',
        name: 'Cyberpunk 2077 Enhanced',
        description: 'Cyberpunk 2077 campaign with advanced cyberware and mods',
        category: 'Video Game RPG',
        minParticipants: 2,
        maxParticipants: 6,
        defaultFeatures: [
          'Real-time Chat',
          'Collaborative Building',
          'Voice Chat',
          'Screen Sharing',
          'File Sharing',
          'Vote System',
          'Timer',
          'Notes',
          'Character Builder',
          'Cyberware Database',
          'Mod Manager',
          'Build Optimizer'
        ],
        settings: {
          gameSystem: 'Cyberpunk 2077',
          characterCreation: true,
          cyberwareSystem: true,
          modIntegration: true,
          buildOptimization: true
        }
      },
      {
        id: 'mod_creation_workshop',
        name: 'Mod Creation Workshop',
        description: 'Collaborative mod creation and development',
        category: 'Mod Development',
        minParticipants: 1,
        maxParticipants: 10,
        defaultFeatures: [
          'Real-time Chat',
          'Collaborative Building',
          'Voice Chat',
          'Screen Sharing',
          'File Sharing',
          'Vote System',
          'Timer',
          'Notes',
          'Code Editor',
          'Asset Manager',
          'Version Control',
          'Testing Tools'
        ],
        settings: {
          gameSystem: 'Multi-Game',
          codeEditing: true,
          assetManagement: true,
          versionControl: true,
          testingFramework: true
        }
      },
      {
        id: 'character_workshop',
        name: 'Character Workshop',
        description: 'Collaborative character building and optimization',
        category: 'Character Development',
        minParticipants: 2,
        maxParticipants: 8,
        defaultFeatures: [
          'Real-time Chat',
          'Collaborative Building',
          'Voice Chat',
          'Screen Sharing',
          'File Sharing',
          'Vote System',
          'Timer',
          'Notes',
          'Character Builder',
          'Build Optimizer',
          'Gear Database',
          'Strategy Planner'
        ],
        settings: {
          gameSystem: 'Multi-Game',
          characterCreation: true,
          buildOptimization: true,
          gearManagement: true,
          strategyPlanning: true
        }
      }
    ];

    res.json({ success: true, templates: enhancedTemplates });
  } catch (error) {
    console.error('Error fetching enhanced templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// 4. Advanced Permission System
router.post('/sessions/:sessionId/permissions', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId, permissions, role } = req.body;

    const updatedPermissions = await sessionManager.updateUserPermissions(sessionId, userId, permissions, role);
    
    res.json({ success: true, permissions: updatedPermissions });
  } catch (error) {
    console.error('Error updating permissions:', error);
    res.status(500).json({ error: 'Failed to update permissions' });
  }
});

router.get('/sessions/:sessionId/permissions', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const permissions = await sessionManager.getSessionPermissions(sessionId);
    
    res.json({ success: true, permissions });
  } catch (error) {
    console.error('Error fetching permissions:', error);
    res.status(500).json({ error: 'Failed to fetch permissions' });
  }
});

// 5. Collaboration Analytics
router.get('/analytics/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const analytics = await sessionManager.getSessionAnalytics(sessionId);
    
    res.json({ success: true, analytics });
  } catch (error) {
    console.error('Error fetching session analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

router.get('/analytics/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const userAnalytics = await sessionManager.getUserCollaborationAnalytics(userId);
    
    res.json({ success: true, analytics: userAnalytics });
  } catch (error) {
    console.error('Error fetching user analytics:', error);
    res.status(500).json({ error: 'Failed to fetch user analytics' });
  }
});

// 6. Enhanced Session Management
router.post('/sessions/:sessionId/features', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { features } = req.body;

    const updatedSession = await sessionManager.updateSessionFeatures(sessionId, features);
    
    res.json({ success: true, session: updatedSession });
  } catch (error) {
    console.error('Error updating session features:', error);
    res.status(500).json({ error: 'Failed to update features' });
  }
});

router.post('/sessions/:sessionId/participants/invite', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { email, role = 'participant', permissions = [] } = req.body;

    const invitation = await sessionManager.inviteParticipant(sessionId, email, role, permissions);
    
    res.json({ success: true, invitation });
  } catch (error) {
    console.error('Error inviting participant:', error);
    res.status(500).json({ error: 'Failed to send invitation' });
  }
});

// 7. Real-time Collaboration Status
router.get('/status/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const status = await realTimeService.getSessionStatus(sessionId);
    
    res.json({ success: true, status });
  } catch (error) {
    console.error('Error fetching session status:', error);
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});

// 8. File Sharing & Collaboration
router.post('/sessions/:sessionId/files', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { fileName, fileType, fileSize, uploadedBy } = req.body;

    const fileRecord = await sessionManager.addSharedFile(sessionId, {
      fileName,
      fileType,
      fileSize,
      uploadedBy,
      uploadDate: new Date()
    });

    // Broadcast file shared event
    realTimeService.broadcastToSession(sessionId, {
      type: 'file_shared',
      data: fileRecord
    });

    res.json({ success: true, file: fileRecord });
  } catch (error) {
    console.error('Error sharing file:', error);
    res.status(500).json({ error: 'Failed to share file' });
  }
});

router.get('/sessions/:sessionId/files', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const files = await sessionManager.getSharedFiles(sessionId);
    
    res.json({ success: true, files });
  } catch (error) {
    console.error('Error fetching shared files:', error);
    res.status(500).json({ error: 'Failed to fetch files' });
  }
});

// 9. Session Notes & Collaboration
router.post('/sessions/:sessionId/notes', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { title, content, createdBy, tags = [] } = req.body;

    const note = await sessionManager.createSessionNote(sessionId, {
      title,
      content,
      createdBy,
      tags,
      createdAt: new Date(),
      lastModified: new Date()
    });

    // Broadcast note created event
    realTimeService.broadcastToSession(sessionId, {
      type: 'note_created',
      data: note
    });

    res.json({ success: true, note });
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

router.put('/sessions/:sessionId/notes/:noteId', async (req, res) => {
  try {
    const { sessionId, noteId } = req.params;
    const { title, content, tags, modifiedBy } = req.body;

    const updatedNote = await sessionManager.updateSessionNote(sessionId, noteId, {
      title,
      content,
      tags,
      modifiedBy,
      lastModified: new Date()
    });

    // Broadcast note updated event
    realTimeService.broadcastToSession(sessionId, {
      type: 'note_updated',
      data: updatedNote
    });

    res.json({ success: true, note: updatedNote });
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// 10. Session Voting & Decision Making
router.post('/sessions/:sessionId/votes', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { question, options, createdBy, expiresAt } = req.body;

    const vote = await sessionManager.createVote(sessionId, {
      question,
      options,
      createdBy,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      createdAt: new Date(),
      votes: []
    });

    // Broadcast vote created event
    realTimeService.broadcastToSession(sessionId, {
      type: 'vote_created',
      data: vote
    });

    res.json({ success: true, vote });
  } catch (error) {
    console.error('Error creating vote:', error);
    res.status(500).json({ error: 'Failed to create vote' });
  }
});

router.post('/sessions/:sessionId/votes/:voteId/cast', async (req, res) => {
  try {
    const { sessionId, voteId } = req.params;
    const { userId, selectedOption } = req.body;

    const voteResult = await sessionManager.castVote(sessionId, voteId, userId, selectedOption);

    // Broadcast vote cast event
    realTimeService.broadcastToSession(sessionId, {
      type: 'vote_cast',
      data: voteResult
    });

    res.json({ success: true, result: voteResult });
  } catch (error) {
    console.error('Error casting vote:', error);
    res.status(500).json({ error: 'Failed to cast vote' });
  }
});

// Keep existing routes for backward compatibility
router.get('/templates', async (req, res) => {
  try {
    const templates = await sessionManager.getSessionTemplates();
    res.json({ success: true, templates });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

router.get('/sessions', async (req, res) => {
  try {
    const sessions = await sessionManager.getUserSessions('user123'); // Placeholder userId
    res.json({ success: true, sessions });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

router.post('/sessions', async (req, res) => {
  try {
    const sessionData = req.body;
    const newSession = await sessionManager.createSession(sessionData);
    res.json({ success: true, session: newSession });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

router.post('/sessions/:sessionId/join', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId, role = 'participant' } = req.body;
    
    const result = await sessionManager.joinSession(sessionId, userId, role);
    res.json({ success: true, result });
  } catch (error) {
    console.error('Error joining session:', error);
    res.status(500).json({ error: 'Failed to join session' });
  }
});

router.post('/sessions/:sessionId/leave', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId } = req.body;
    
    const result = await sessionManager.leaveSession(sessionId, userId);
    res.json({ success: true, result });
  } catch (error) {
    console.error('Error leaving session:', error);
    res.status(500).json({ error: 'Failed to leave session' });
  }
});

router.get('/sessions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await sessionManager.getSession(sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    res.json({ success: true, session });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

router.get('/sessions/:sessionId/participants', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const participants = await sessionManager.getSessionParticipants(sessionId);
    res.json({ success: true, participants });
  } catch (error) {
    console.error('Error fetching participants:', error);
    res.status(500).json({ error: 'Failed to fetch participants' });
  }
});

router.get('/sessions/:sessionId/game-state', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const gameState = await sessionManager.getSessionGameState(sessionId);
    res.json({ success: true, gameState });
  } catch (error) {
    console.error('Error fetching game state:', error);
    res.status(500).json({ error: 'Failed to fetch game state' });
  }
});

router.get('/sessions/:sessionId/resources', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const resources = await sessionManager.getSessionResources(sessionId);
    res.json({ success: true, resources });
  } catch (error) {
    console.error('Error fetching resources:', error);
    res.status(500).json({ error: 'Failed to fetch resources' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const stats = await sessionManager.getCollaborationStats();
    res.json({ success: true, stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/public-sessions', async (req, res) => {
  try {
    const publicSessions = await sessionManager.getPublicSessions();
    res.json({ success: true, sessions: publicSessions });
  } catch (error) {
    console.error('Error fetching public sessions:', error);
    res.status(500).json({ error: 'Failed to fetch public sessions' });
  }
});

module.exports = router;
