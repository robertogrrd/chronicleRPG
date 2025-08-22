const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

class RealTimeCollaboration {
  constructor() {
    this.wss = null;
    this.clients = new Map(); // Map of client connections
    this.sessions = new Map(); // Map of active sessions
    this.rooms = new Map(); // Map of room participants
    this.messageHistory = new Map(); // Map of message history per session
    this.typingUsers = new Map(); // Map of typing users per session
    this.collaborativeBuilds = new Map(); // Map of collaborative builds per session
    this.sessionStatus = new Map(); // Map of session status and metadata
    
    // Initialize demo data
    this.initializeDemoData();
  }

  initializeDemoData() {
    // Demo session status
    this.sessionStatus.set('demo-session-1', {
      sessionId: 'demo-session-1',
      status: 'active',
      participants: ['user123', 'user456'],
      lastActivity: new Date(),
      features: ['Real-time Chat', 'Collaborative Building', 'Character Sheets'],
      metadata: {
        gameSystem: 'D&D 5e',
        currentTurn: 'user123',
        round: 1
      }
    });

    this.sessionStatus.set('demo-session-2', {
      sessionId: 'demo-session-2',
      status: 'active',
      participants: ['user123'],
      lastActivity: new Date(),
      features: ['Real-time Chat', 'Collaborative Building', 'Build Optimizer'],
      metadata: {
        gameSystem: 'Cyberpunk 2077',
        currentBuild: 'Stealth Netrunner',
        buildProgress: 0.6
      }
    });

    // Demo collaborative builds
    this.collaborativeBuilds.set('demo-session-2', [
      {
        id: 'build-1',
        sessionId: 'demo-session-2',
        name: 'Stealth Netrunner',
        characterConcept: 'A stealth-focused netrunner with high intelligence',
        createdBy: 'user123',
        createdAt: new Date(),
        participants: ['user123'],
        builds: [],
        status: 'active',
        lastModified: new Date(),
        lastModifiedBy: 'user123'
      }
    ]);
  }

  initialize(server) {
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws/collaboration'
    });

    this.wss.on('connection', this.handleConnection.bind(this));
    
    console.log('🔌 Real-time Collaboration WebSocket server initialized');
  }

  handleConnection(ws, req) {
    try {
      // Extract token from query string or headers
      const url = new URL(req.url, `http://${req.headers.host}`);
      const token = url.searchParams.get('token') || req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        console.log('Connection attempt without token');
        ws.close(1008, 'Authentication required');
        return;
      }

      // Verify JWT token (for now, accept any token for demo purposes)
      let userId = 'anonymous';
      try {
        // In production, verify the actual JWT token
        // const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // userId = decoded.userId;
        userId = 'user123'; // Demo user ID
      } catch (error) {
        console.log('Invalid token, using anonymous user');
        userId = 'anonymous';
      }

      // Store client connection
      const clientId = `${userId}-${Date.now()}`;
      this.clients.set(clientId, {
        ws,
        userId,
        connectedAt: new Date(),
        sessions: new Set(),
        isTyping: false
      });

      console.log(`🔌 Client connected: ${clientId} (${userId})`);

      // Send connection confirmation
      this.sendToClient(clientId, {
        type: 'connection_established',
        data: {
          clientId,
          userId,
          timestamp: new Date(),
          message: 'Connected to collaboration service'
        }
      });

      // Handle incoming messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data);
          this.handleMessage(clientId, message);
        } catch (error) {
          console.error('Error parsing message:', error);
          this.sendToClient(clientId, {
            type: 'error',
            data: { error: 'Invalid message format' }
          });
        }
      });

      // Handle client disconnection
      ws.on('close', () => {
        this.handleDisconnection(clientId);
      });

      // Handle errors
      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.handleDisconnection(clientId);
      });

    } catch (error) {
      console.error('Connection error:', error);
      ws.close(1011, 'Internal server error');
    }
  }

  handleMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) {
      console.error('Unknown client:', clientId);
      return;
    }

    const { type, data, sessionId } = message;

    try {
      switch (type) {
        case 'join_session':
          this.handleJoinSession(clientId, sessionId, data);
          break;
          
        case 'leave_session':
          this.handleLeaveSession(clientId, sessionId);
          break;
          
        case 'chat_message':
          this.handleChatMessage(clientId, sessionId, data);
          break;
          
        case 'typing_start':
          this.handleTypingStart(clientId, sessionId);
          break;
          
        case 'typing_stop':
          this.handleTypingStop(clientId, sessionId);
          break;
          
        case 'build_update':
          this.handleBuildUpdate(clientId, sessionId, data);
          break;
          
        case 'file_share':
          this.handleFileShare(clientId, sessionId, data);
          break;
          
        case 'note_create':
          this.handleNoteCreate(clientId, sessionId, data);
          break;
          
        case 'vote_create':
          this.handleVoteCreate(clientId, sessionId, data);
          break;
          
        case 'vote_cast':
          this.handleVoteCast(clientId, sessionId, data);
          break;
          
        case 'session_status':
          this.handleSessionStatusRequest(clientId, sessionId);
          break;
          
        case 'ping':
          this.sendToClient(clientId, { type: 'pong', data: { timestamp: new Date() } });
          break;
          
        default:
          console.log(`Unknown message type: ${type}`);
          this.sendToClient(clientId, {
            type: 'error',
            data: { error: `Unknown message type: ${type}` }
          });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      this.sendToClient(clientId, {
        type: 'error',
        data: { error: 'Failed to process message' }
      });
    }
  }

  // Session Management
  handleJoinSession(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Add client to session
    if (!this.rooms.has(sessionId)) {
      this.rooms.set(sessionId, new Set());
    }
    
    this.rooms.get(sessionId).add(clientId);
    client.sessions.add(sessionId);

    // Update session status
    if (!this.sessionStatus.has(sessionId)) {
      this.sessionStatus.set(sessionId, {
        sessionId,
        status: 'active',
        participants: [client.userId],
        lastActivity: new Date(),
        features: data.features || [],
        metadata: data.metadata || {}
      });
    } else {
      const session = this.sessionStatus.get(sessionId);
      if (!session.participants.includes(client.userId)) {
        session.participants.push(client.userId);
      }
      session.lastActivity = new Date();
    }

    // Notify all participants
    this.broadcastToSession(sessionId, {
      type: 'user_joined',
      data: {
        userId: client.userId,
        sessionId,
        timestamp: new Date(),
        participantCount: this.rooms.get(sessionId).size
      }
    });

    // Send session info to new participant
    this.sendToClient(clientId, {
      type: 'session_joined',
      data: {
        sessionId,
        participants: Array.from(this.rooms.get(sessionId)).map(id => this.clients.get(id)?.userId),
        sessionInfo: this.sessionStatus.get(sessionId),
        messageHistory: this.messageHistory.get(sessionId) || []
      }
    });

    console.log(`👥 User ${client.userId} joined session ${sessionId}`);
  }

  handleLeaveSession(clientId, sessionId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Remove client from session
    if (this.rooms.has(sessionId)) {
      this.rooms.get(sessionId).delete(clientId);
      client.sessions.delete(sessionId);

      // Update session status
      if (this.sessionStatus.has(sessionId)) {
        const session = this.sessionStatus.get(sessionId);
        session.participants = session.participants.filter(id => id !== client.userId);
        session.lastActivity = new Date();

        // Close session if no participants
        if (session.participants.length === 0) {
          session.status = 'inactive';
        }
      }

      // Notify remaining participants
      this.broadcastToSession(sessionId, {
        type: 'user_left',
        data: {
          userId: client.userId,
          sessionId,
          timestamp: new Date(),
          participantCount: this.rooms.get(sessionId)?.size || 0
        }
      });

      console.log(`👋 User ${client.userId} left session ${sessionId}`);
    }
  }

  // Real-time Chat
  handleChatMessage(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const message = {
      id: Date.now(),
      sessionId,
      userId: client.userId,
      message: data.message,
      messageType: data.messageType || 'text',
      timestamp: new Date(),
      metadata: {
        isEdited: false,
        isDeleted: false,
        reactions: [],
        replies: []
      }
    };

    // Store message in history
    if (!this.messageHistory.has(sessionId)) {
      this.messageHistory.set(sessionId, []);
    }
    this.messageHistory.get(sessionId).push(message);

    // Broadcast to all session participants
    this.broadcastToSession(sessionId, {
      type: 'chat_message',
      data: message
    });

    // Update session activity
    if (this.sessionStatus.has(sessionId)) {
      const session = this.sessionStatus.get(sessionId);
      session.lastActivity = new Date();
    }

    console.log(`💬 Chat message in session ${sessionId}: ${client.userId}`);
  }

  // Typing Indicators
  handleTypingStart(clientId, sessionId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.isTyping = true;
    
    if (!this.typingUsers.has(sessionId)) {
      this.typingUsers.set(sessionId, new Set());
    }
    this.typingUsers.get(sessionId).add(client.userId);

    // Broadcast typing indicator
    this.broadcastToSession(sessionId, {
      type: 'typing_start',
      data: {
        userId: client.userId,
        sessionId,
        timestamp: new Date()
      }
    });
  }

  handleTypingStop(clientId, sessionId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.isTyping = false;
    
    if (this.typingUsers.has(sessionId)) {
      this.typingUsers.get(sessionId).delete(client.userId);
    }

    // Broadcast typing stop
    this.broadcastToSession(sessionId, {
      type: 'typing_stop',
      data: {
        userId: client.userId,
        sessionId,
        timestamp: new Date()
      }
    });
  }

  // Collaborative Building
  handleBuildUpdate(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Update collaborative build
    if (!this.collaborativeBuilds.has(sessionId)) {
      this.collaborativeBuilds.set(sessionId, []);
    }

    const builds = this.collaborativeBuilds.get(sessionId);
    const buildIndex = builds.findIndex(b => b.id === data.buildId);
    
    if (buildIndex !== -1) {
      builds[buildIndex] = {
        ...builds[buildIndex],
        ...data.updates,
        lastModified: new Date(),
        lastModifiedBy: client.userId
      };
    } else {
      // Create new build
      builds.push({
        id: data.buildId || `build-${Date.now()}`,
        sessionId,
        name: data.name || 'Collaborative Build',
        characterConcept: data.characterConcept || '',
        createdBy: client.userId,
        createdAt: new Date(),
        participants: [client.userId],
        builds: data.builds || [],
        status: 'active',
        metadata: data.metadata || {}
      });
    }

    // Broadcast build update
    this.broadcastToSession(sessionId, {
      type: 'build_updated',
      data: {
        buildId: data.buildId,
        updates: data.updates,
        userId: client.userId,
        timestamp: new Date()
      }
    });

    console.log(`🔨 Build update in session ${sessionId}: ${client.userId}`);
  }

  // File Sharing
  handleFileShare(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const fileRecord = {
      id: `file-${Date.now()}`,
      sessionId,
      fileName: data.fileName,
      fileType: data.fileType,
      fileSize: data.fileSize,
      uploadedBy: client.userId,
      uploadDate: new Date(),
      metadata: data.metadata || {}
    };

    // Broadcast file shared event
    this.broadcastToSession(sessionId, {
      type: 'file_shared',
      data: fileRecord
    });

    console.log(`📁 File shared in session ${sessionId}: ${client.userId}`);
  }

  // Session Notes
  handleNoteCreate(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const note = {
      id: `note-${Date.now()}`,
      sessionId,
      title: data.title,
      content: data.content,
      createdBy: client.userId,
      tags: data.tags || [],
      createdAt: new Date(),
      lastModified: new Date(),
      metadata: data.metadata || {}
    };

    // Broadcast note created event
    this.broadcastToSession(sessionId, {
      type: 'note_created',
      data: note
    });

    console.log(`📝 Note created in session ${sessionId}: ${client.userId}`);
  }

  // Voting System
  handleVoteCreate(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const vote = {
      id: `vote-${Date.now()}`,
      sessionId,
      question: data.question,
      options: data.options,
      createdBy: client.userId,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      createdAt: new Date(),
      votes: [],
      status: 'active'
    };

    // Broadcast vote created event
    this.broadcastToSession(sessionId, {
      type: 'vote_created',
      data: vote
    });

    console.log(`🗳️ Vote created in session ${sessionId}: ${client.userId}`);
  }

  handleVoteCast(clientId, sessionId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const voteResult = {
      voteId: data.voteId,
      sessionId,
      userId: client.userId,
      selectedOption: data.selectedOption,
      timestamp: new Date()
    };

    // Broadcast vote cast event
    this.broadcastToSession(sessionId, {
      type: 'vote_cast',
      data: voteResult
    });

    console.log(`🗳️ Vote cast in session ${sessionId}: ${client.userId}`);
  }

  // Session Status
  handleSessionStatusRequest(clientId, sessionId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const status = this.sessionStatus.get(sessionId);
    if (status) {
      this.sendToClient(clientId, {
        type: 'session_status',
        data: status
      });
    }
  }

  // Utility Methods
  sendToClient(clientId, message) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error('Error sending message to client:', error);
      }
    }
  }

  broadcastToSession(sessionId, message) {
    if (!this.rooms.has(sessionId)) return;

    const participants = this.rooms.get(sessionId);
    participants.forEach(clientId => {
      this.sendToClient(clientId, message);
    });
  }

  broadcastToAll(message) {
    this.clients.forEach((client, clientId) => {
      this.sendToClient(clientId, message);
    });
  }

  // Session Status Management
  getSessionStatus(sessionId) {
    return this.sessionStatus.get(sessionId) || null;
  }

  updateSessionStatus(sessionId, updates) {
    if (this.sessionStatus.has(sessionId)) {
      const session = this.sessionStatus.get(sessionId);
      Object.assign(session, updates);
      session.lastActivity = new Date();
    }
  }

  // Disconnection Handling
  handleDisconnection(clientId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    console.log(`🔌 Client disconnected: ${clientId} (${client.userId})`);

    // Remove from all sessions
    client.sessions.forEach(sessionId => {
      this.handleLeaveSession(clientId, sessionId);
    });

    // Remove client
    this.clients.delete(clientId);
  }

  // Cleanup and Maintenance
  cleanup() {
    const now = new Date();
    const inactiveThreshold = 30 * 60 * 1000; // 30 minutes

    // Clean up inactive sessions
    this.sessionStatus.forEach((session, sessionId) => {
      if (session.status === 'active' && 
          now - session.lastActivity > inactiveThreshold) {
        session.status = 'inactive';
        console.log(`🏚️ Session ${sessionId} marked as inactive`);
      }
    });

    // Clean up old message history (keep last 100 messages per session)
    this.messageHistory.forEach((messages, sessionId) => {
      if (messages.length > 100) {
        this.messageHistory.set(sessionId, messages.slice(-100));
      }
    });

    // Clean up typing indicators
    this.typingUsers.forEach((users, sessionId) => {
      if (users.size === 0) {
        this.typingUsers.delete(sessionId);
      }
    });
  }

  // Get connection statistics
  getStats() {
    return {
      totalClients: this.clients.size,
      totalSessions: this.sessionStatus.size,
      activeSessions: Array.from(this.sessionStatus.values())
        .filter(s => s.status === 'active').length,
      totalRooms: this.rooms.size,
      messageHistorySize: Array.from(this.messageHistory.values())
        .reduce((sum, messages) => sum + messages.length, 0)
    };
  }

  // Graceful shutdown
  shutdown() {
    console.log('🔄 Shutting down Real-time Collaboration service...');
    
    // Close all client connections
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.close(1001, 'Server shutdown');
      }
    });

    // Close WebSocket server
    if (this.wss) {
      this.wss.close();
    }

    console.log('✅ Real-time Collaboration service shutdown complete');
  }
}

module.exports = RealTimeCollaboration;
