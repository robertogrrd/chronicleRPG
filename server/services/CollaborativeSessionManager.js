class CollaborativeSessionManager {
  constructor() {
    this.sessions = new Map();
    this.userSessions = new Map();
    this.sessionTemplates = new Map();
    this.chatHistory = new Map();
    this.collaborativeBuilds = new Map();
    this.sessionNotes = new Map();
    this.sessionVotes = new Map();
    this.sharedFiles = new Map();
    
    this.initializeTemplates();
  }

  initializeTemplates() {
    const defaultTemplates = [
      {
        id: 'dnd5e_basic',
        name: 'D&D 5e Basic Session',
        description: 'Basic D&D 5e session template',
        category: 'Tabletop RPG',
        features: ['Real-time Chat', 'Character Sheets', 'Dice Rolling'],
        settings: { gameSystem: 'D&D 5e' }
      },
      {
        id: 'cyberpunk_basic',
        name: 'Cyberpunk 2077 Session',
        description: 'Cyberpunk 2077 character building session',
        category: 'Video Game RPG',
        features: ['Real-time Chat', 'Character Builder', 'Mod Manager'],
        settings: { gameSystem: 'Cyberpunk 2077' }
      }
    ];

    defaultTemplates.forEach(template => {
      this.sessionTemplates.set(template.id, template);
    });
  }

  // Session Management
  async createSession(sessionData) {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const session = {
      id: sessionId,
      name: sessionData.name || 'Collaborative Session',
      description: sessionData.description || '',
      createdBy: sessionData.createdBy || 'unknown',
      createdAt: new Date(),
      lastActivity: new Date(),
      status: 'active',
      participants: [sessionData.createdBy].filter(Boolean),
      features: sessionData.features || ['Real-time Chat'],
      settings: sessionData.settings || {},
      isPublic: sessionData.isPublic || false,
      maxParticipants: sessionData.maxParticipants || 10
    };

    this.sessions.set(sessionId, session);
    
    // Add to user's sessions
    if (sessionData.createdBy) {
      if (!this.userSessions.has(sessionData.createdBy)) {
        this.userSessions.set(sessionData.createdBy, new Set());
      }
      this.userSessions.get(sessionData.createdBy).add(sessionId);
    }

    return session;
  }

  async getSession(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  async getUserSessions(userId) {
    const userSessionIds = this.userSessions.get(userId) || new Set();
    const sessions = Array.from(userSessionIds)
      .map(id => this.sessions.get(id))
      .filter(Boolean);
    
    return sessions;
  }

  async getPublicSessions() {
    return Array.from(this.sessions.values())
      .filter(session => session.isPublic && session.status === 'active');
  }

  async joinSession(sessionId, userId, role = 'participant') {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (session.participants.length >= session.maxParticipants) {
      throw new Error('Session is full');
    }

    if (!session.participants.includes(userId)) {
      session.participants.push(userId);
      session.lastActivity = new Date();
    }

    // Add to user's sessions
    if (!this.userSessions.has(userId)) {
      this.userSessions.set(userId, new Set());
    }
    this.userSessions.get(userId).add(sessionId);

    return { sessionId, userId, role, joinedAt: new Date() };
  }

  async leaveSession(sessionId, userId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    session.participants = session.participants.filter(id => id !== userId);
    session.lastActivity = new Date();

    // Remove from user's sessions
    if (this.userSessions.has(userId)) {
      this.userSessions.get(userId).delete(sessionId);
    }

    // Deactivate session if no participants
    if (session.participants.length === 0) {
      session.status = 'inactive';
    }

    return { sessionId, userId, leftAt: new Date() };
  }

  async getSessionParticipants(sessionId) {
    const session = this.sessions.get(sessionId);
    return session ? session.participants : [];
  }

  // Chat Management
  async getChatHistory(sessionId, limit = 50, offset = 0) {
    const messages = this.chatHistory.get(sessionId) || [];
    return messages.slice(offset, offset + limit);
  }

  async addChatMessage(sessionId, message) {
    if (!this.chatHistory.has(sessionId)) {
      this.chatHistory.set(sessionId, []);
    }

    const chatMessage = {
      id: Date.now(),
      sessionId,
      ...message,
      timestamp: new Date()
    };

    this.chatHistory.get(sessionId).push(chatMessage);

    // Keep only last 1000 messages
    const messages = this.chatHistory.get(sessionId);
    if (messages.length > 1000) {
      this.chatHistory.set(sessionId, messages.slice(-1000));
    }

    return chatMessage;
  }

  // Collaborative Builds
  async createCollaborativeBuild(sessionId, userId, buildData) {
    if (!this.collaborativeBuilds.has(sessionId)) {
      this.collaborativeBuilds.set(sessionId, []);
    }

    const build = {
      id: `build_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId,
      createdBy: userId,
      createdAt: new Date(),
      lastModified: new Date(),
      lastModifiedBy: userId,
      ...buildData
    };

    this.collaborativeBuilds.get(sessionId).push(build);
    return build;
  }

  async updateCollaborativeBuild(sessionId, buildId, userId, updates) {
    const builds = this.collaborativeBuilds.get(sessionId) || [];
    const buildIndex = builds.findIndex(b => b.id === buildId);
    
    if (buildIndex === -1) {
      throw new Error('Build not found');
    }

    builds[buildIndex] = {
      ...builds[buildIndex],
      ...updates,
      lastModified: new Date(),
      lastModifiedBy: userId
    };

    return builds[buildIndex];
  }

  async getSessionBuilds(sessionId) {
    return this.collaborativeBuilds.get(sessionId) || [];
  }

  // Session Notes
  async createSessionNote(sessionId, noteData) {
    if (!this.sessionNotes.has(sessionId)) {
      this.sessionNotes.set(sessionId, []);
    }

    const note = {
      id: `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId,
      ...noteData,
      createdAt: new Date(),
      lastModified: new Date()
    };

    this.sessionNotes.get(sessionId).push(note);
    return note;
  }

  async updateSessionNote(sessionId, noteId, updates) {
    const notes = this.sessionNotes.get(sessionId) || [];
    const noteIndex = notes.findIndex(n => n.id === noteId);
    
    if (noteIndex === -1) {
      throw new Error('Note not found');
    }

    notes[noteIndex] = {
      ...notes[noteIndex],
      ...updates,
      lastModified: new Date()
    };

    return notes[noteIndex];
  }

  async getSessionNotes(sessionId) {
    return this.sessionNotes.get(sessionId) || [];
  }

  // Voting System
  async createVote(sessionId, voteData) {
    if (!this.sessionVotes.has(sessionId)) {
      this.sessionVotes.set(sessionId, []);
    }

    const vote = {
      id: `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId,
      ...voteData,
      createdAt: new Date(),
      votes: [],
      status: 'active'
    };

    this.sessionVotes.get(sessionId).push(vote);
    return vote;
  }

  async castVote(sessionId, voteId, userId, selectedOption) {
    const votes = this.sessionVotes.get(sessionId) || [];
    const vote = votes.find(v => v.id === voteId);
    
    if (!vote) {
      throw new Error('Vote not found');
    }

    if (vote.status !== 'active') {
      throw new Error('Vote is not active');
    }

    // Remove existing vote from this user
    vote.votes = vote.votes.filter(v => v.userId !== userId);
    
    // Add new vote
    vote.votes.push({
      userId,
      selectedOption,
      timestamp: new Date()
    });

    return {
      voteId,
      userId,
      selectedOption,
      totalVotes: vote.votes.length,
      timestamp: new Date()
    };
  }

  async getSessionVotes(sessionId) {
    return this.sessionVotes.get(sessionId) || [];
  }

  // File Sharing
  async addSharedFile(sessionId, fileData) {
    if (!this.sharedFiles.has(sessionId)) {
      this.sharedFiles.set(sessionId, []);
    }

    const file = {
      id: `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId,
      ...fileData,
      uploadDate: new Date()
    };

    this.sharedFiles.get(sessionId).push(file);
    return file;
  }

  async getSharedFiles(sessionId) {
    return this.sharedFiles.get(sessionId) || [];
  }

  // Session Templates
  async getSessionTemplates() {
    return Array.from(this.sessionTemplates.values());
  }

  async createSessionTemplate(templateData) {
    const templateId = `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const template = {
      id: templateId,
      ...templateData,
      createdAt: new Date()
    };

    this.sessionTemplates.set(templateId, template);
    return template;
  }

  // Analytics and Stats
  async getSessionAnalytics(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return null;
    }

    const chatMessages = this.chatHistory.get(sessionId) || [];
    const builds = this.collaborativeBuilds.get(sessionId) || [];
    const notes = this.sessionNotes.get(sessionId) || [];
    const votes = this.sessionVotes.get(sessionId) || [];
    const files = this.sharedFiles.get(sessionId) || [];

    return {
      sessionId,
      totalMessages: chatMessages.length,
      totalBuilds: builds.length,
      totalNotes: notes.length,
      totalVotes: votes.length,
      totalFiles: files.length,
      participantCount: session.participants.length,
      sessionDuration: new Date() - session.createdAt,
      lastActivity: session.lastActivity
    };
  }

  async getUserCollaborationAnalytics(userId) {
    const userSessionIds = this.userSessions.get(userId) || new Set();
    const totalSessions = userSessionIds.size;
    
    let totalMessages = 0;
    let totalBuilds = 0;
    let totalNotes = 0;

    for (const sessionId of userSessionIds) {
      const messages = this.chatHistory.get(sessionId) || [];
      const builds = this.collaborativeBuilds.get(sessionId) || [];
      const notes = this.sessionNotes.get(sessionId) || [];

      totalMessages += messages.filter(m => m.userId === userId).length;
      totalBuilds += builds.filter(b => b.createdBy === userId).length;
      totalNotes += notes.filter(n => n.createdBy === userId).length;
    }

    return {
      userId,
      totalSessions,
      totalMessages,
      totalBuilds,
      totalNotes
    };
  }

  async getCollaborationStats() {
    const totalSessions = this.sessions.size;
    const activeSessions = Array.from(this.sessions.values())
      .filter(s => s.status === 'active').length;
    
    let totalMessages = 0;
    let totalBuilds = 0;
    let totalNotes = 0;

    this.chatHistory.forEach(messages => {
      totalMessages += messages.length;
    });

    this.collaborativeBuilds.forEach(builds => {
      totalBuilds += builds.length;
    });

    this.sessionNotes.forEach(notes => {
      totalNotes += notes.length;
    });

    return {
      totalSessions,
      activeSessions,
      totalMessages,
      totalBuilds,
      totalNotes,
      totalUsers: this.userSessions.size
    };
  }

  // Session Game State
  async getSessionGameState(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return null;
    }

    return {
      sessionId,
      gameSystem: session.settings.gameSystem,
      currentPhase: session.settings.currentPhase || 'setup',
      gameData: session.settings.gameData || {}
    };
  }

  async updateSessionGameState(sessionId, gameStateUpdates) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    session.settings = {
      ...session.settings,
      ...gameStateUpdates,
      lastUpdated: new Date()
    };

    return session.settings;
  }

  // Session Resources
  async getSessionResources(sessionId) {
    const builds = this.collaborativeBuilds.get(sessionId) || [];
    const notes = this.sessionNotes.get(sessionId) || [];
    const files = this.sharedFiles.get(sessionId) || [];

    return {
      builds,
      notes,
      files
    };
  }

  // Permission Management
  async updateUserPermissions(sessionId, userId, permissions, role) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!session.userPermissions) {
      session.userPermissions = {};
    }

    session.userPermissions[userId] = {
      role,
      permissions,
      updatedAt: new Date()
    };

    return session.userPermissions[userId];
  }

  async getSessionPermissions(sessionId) {
    const session = this.sessions.get(sessionId);
    return session?.userPermissions || {};
  }

  // Session Features
  async updateSessionFeatures(sessionId, features) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    session.features = features;
    session.lastActivity = new Date();

    return session;
  }

  // Participant Invitation
  async inviteParticipant(sessionId, email, role, permissions) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const invitation = {
      id: `invite_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId,
      email,
      role,
      permissions,
      status: 'pending',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    };

    // In a real implementation, you would send an email here
    console.log(`Invitation sent to ${email} for session ${sessionId}`);

    return invitation;
  }
}

module.exports = CollaborativeSessionManager;