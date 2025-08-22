class WebSocketService {
  constructor() {
    this.ws = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 5000;
    this.messageQueue = [];
    this.eventListeners = new Map();
    this.currentSessionId = null;
    this.userId = null;
    this.token = null;
  }

  /**
   * Connect to WebSocket server
   * @param {string} token - JWT token for authentication
   * @param {string} userId - User ID
   */
  connect(token, userId) {
    if (this.ws && this.isConnected) {
      console.log('WebSocket already connected');
      return;
    }

    this.token = token;
    this.userId = userId;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/collaboration?token=${encodeURIComponent(token)}`;

    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);

      console.log('🔌 Connecting to WebSocket server...');
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      this.handleReconnect();
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'Client disconnecting');
      this.ws = null;
    }
    this.isConnected = false;
    this.currentSessionId = null;
    this.reconnectAttempts = 0;
  }

  /**
   * Join a collaboration session
   * @param {string} sessionId - Session ID to join
   * @param {Object} options - Additional options (features, metadata)
   */
  joinSession(sessionId, options = {}) {
    this.currentSessionId = sessionId;
    this.send({
      type: 'join_session',
      sessionId,
      data: {
        features: options.features || ['Real-time Chat', 'Character Sharing'],
        metadata: options.metadata || {}
      }
    });
  }

  /**
   * Leave current collaboration session
   */
  leaveSession() {
    if (this.currentSessionId) {
      this.send({
        type: 'leave_session',
        sessionId: this.currentSessionId
      });
      this.currentSessionId = null;
    }
  }

  /**
   * Send chat message to current session
   * @param {string} message - Message content
   * @param {string} messageType - Type of message (text, system, etc.)
   */
  sendChatMessage(message, messageType = 'text') {
    if (!this.currentSessionId) {
      console.warn('Cannot send chat message: not in a session');
      return;
    }

    this.send({
      type: 'chat_message',
      sessionId: this.currentSessionId,
      data: {
        message,
        messageType
      }
    });
  }

  /**
   * Share character data in real-time
   * @param {Object} characterData - Character data to share
   */
  shareCharacter(characterData) {
    if (!this.currentSessionId) {
      console.warn('Cannot share character: not in a session');
      return;
    }

    this.send({
      type: 'character_share',
      sessionId: this.currentSessionId,
      data: {
        character: characterData,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Update character build in real-time
   * @param {string} buildId - Build ID
   * @param {Object} updates - Build updates
   */
  updateBuild(buildId, updates) {
    if (!this.currentSessionId) {
      console.warn('Cannot update build: not in a session');
      return;
    }

    this.send({
      type: 'build_update',
      sessionId: this.currentSessionId,
      data: {
        buildId,
        updates,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Send typing indicator
   * @param {boolean} isTyping - Whether user is typing
   */
  setTyping(isTyping) {
    if (!this.currentSessionId) return;

    this.send({
      type: isTyping ? 'typing_start' : 'typing_stop',
      sessionId: this.currentSessionId
    });
  }

  /**
   * Share mod installation progress
   * @param {Object} progressData - Progress information
   */
  shareModProgress(progressData) {
    if (!this.currentSessionId) return;

    this.send({
      type: 'mod_progress',
      sessionId: this.currentSessionId,
      data: {
        ...progressData,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Send file sharing notification
   * @param {Object} fileInfo - File information
   */
  shareFile(fileInfo) {
    if (!this.currentSessionId) return;

    this.send({
      type: 'file_share',
      sessionId: this.currentSessionId,
      data: fileInfo
    });
  }

  /**
   * Create a note in the session
   * @param {Object} noteData - Note data
   */
  createNote(noteData) {
    if (!this.currentSessionId) return;

    this.send({
      type: 'note_create',
      sessionId: this.currentSessionId,
      data: noteData
    });
  }

  /**
   * Create a vote in the session
   * @param {Object} voteData - Vote data
   */
  createVote(voteData) {
    if (!this.currentSessionId) return;

    this.send({
      type: 'vote_create',
      sessionId: this.currentSessionId,
      data: voteData
    });
  }

  /**
   * Cast a vote
   * @param {string} voteId - Vote ID
   * @param {string} selectedOption - Selected option
   */
  castVote(voteId, selectedOption) {
    if (!this.currentSessionId) return;

    this.send({
      type: 'vote_cast',
      sessionId: this.currentSessionId,
      data: {
        voteId,
        selectedOption
      }
    });
  }

  /**
   * Request session status
   */
  requestSessionStatus() {
    if (!this.currentSessionId) return;

    this.send({
      type: 'session_status',
      sessionId: this.currentSessionId
    });
  }

  /**
   * Send ping to server
   */
  ping() {
    this.send({
      type: 'ping',
      data: { timestamp: new Date().toISOString() }
    });
  }

  /**
   * Add event listener
   * @param {string} eventType - Event type to listen for
   * @param {Function} callback - Callback function
   */
  on(eventType, callback) {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, []);
    }
    this.eventListeners.get(eventType).push(callback);
  }

  /**
   * Remove event listener
   * @param {string} eventType - Event type
   * @param {Function} callback - Callback function to remove
   */
  off(eventType, callback) {
    if (this.eventListeners.has(eventType)) {
      const listeners = this.eventListeners.get(eventType);
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Send message to WebSocket server
   * @param {Object} message - Message to send
   */
  send(message) {
    if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error('Error sending WebSocket message:', error);
        this.messageQueue.push(message);
      }
    } else {
      // Queue message for when connection is restored
      this.messageQueue.push(message);
      console.log('Message queued (not connected):', message.type);
    }
  }

  /**
   * Handle WebSocket connection open
   */
  handleOpen() {
    console.log('✅ WebSocket connected');
    this.isConnected = true;
    this.reconnectAttempts = 0;
    
    // Send queued messages
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.send(message);
    }

    this.emit('connected', { userId: this.userId });
  }

  /**
   * Handle incoming WebSocket message
   * @param {MessageEvent} event - WebSocket message event
   */
  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      const { type, data } = message;

      console.log('📨 WebSocket message received:', type, data);

      // Emit specific event for message type
      this.emit(type, data);
      
      // Emit general message event
      this.emit('message', message);

    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  }

  /**
   * Handle WebSocket connection close
   * @param {CloseEvent} event - Close event
   */
  handleClose(event) {
    console.log('🔌 WebSocket disconnected:', event.code, event.reason);
    this.isConnected = false;
    
    this.emit('disconnected', { 
      code: event.code, 
      reason: event.reason 
    });

    // Attempt reconnection if not intentional disconnect
    if (event.code !== 1000) {
      this.handleReconnect();
    }
  }

  /**
   * Handle WebSocket error
   * @param {Event} event - Error event
   */
  handleError(event) {
    console.error('❌ WebSocket error:', event);
    this.emit('error', event);
  }

  /**
   * Handle reconnection logic
   */
  handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('reconnect_failed');
      return;
    }

    this.reconnectAttempts++;
    console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
    
    setTimeout(() => {
      if (this.token && this.userId) {
        this.connect(this.token, this.userId);
      }
    }, this.reconnectInterval * this.reconnectAttempts);
  }

  /**
   * Emit event to registered listeners
   * @param {string} eventType - Event type
   * @param {*} data - Event data
   */
  emit(eventType, data) {
    if (this.eventListeners.has(eventType)) {
      this.eventListeners.get(eventType).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in event listener:', error);
        }
      });
    }
  }

  /**
   * Get connection status
   * @returns {Object} Connection status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      currentSessionId: this.currentSessionId,
      userId: this.userId,
      reconnectAttempts: this.reconnectAttempts,
      queuedMessages: this.messageQueue.length
    };
  }
}

// Create singleton instance
const webSocketService = new WebSocketService();

export default webSocketService;