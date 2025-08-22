import { useState, useEffect, useCallback, useRef } from 'react';
import webSocketService from '../services/WebSocketService';

/**
 * Custom hook for WebSocket functionality
 * @param {Object} options - Hook options
 * @returns {Object} WebSocket state and methods
 */
export const useWebSocket = (options = {}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [sessionInfo, setSessionInfo] = useState(null);

  const eventListenersRef = useRef(new Map());

  // Set up event listeners
  useEffect(() => {
    const setupEventListeners = () => {
      // Connection events
      webSocketService.on('connected', (data) => {
        setIsConnected(true);
        setConnectionStatus('connected');
        console.log('🔌 Connected to collaboration service');
      });

      webSocketService.on('disconnected', (data) => {
        setIsConnected(false);
        setConnectionStatus('disconnected');
        console.log('🔌 Disconnected from collaboration service');
      });

      webSocketService.on('reconnect_failed', () => {
        setConnectionStatus('failed');
      });

      // Session events
      webSocketService.on('session_joined', (data) => {
        setSessionInfo(data.sessionInfo);
        setParticipants(data.participants || []);
        setChatMessages(data.messageHistory || []);
        console.log('👥 Joined session:', data.sessionId);
      });

      webSocketService.on('user_joined', (data) => {
        setParticipants(prev => [...prev, data.userId]);
      });

      webSocketService.on('user_left', (data) => {
        setParticipants(prev => prev.filter(p => p !== data.userId));
      });

      // Chat events
      webSocketService.on('chat_message', (data) => {
        setChatMessages(prev => [...prev, data]);
      });

      webSocketService.on('typing_start', (data) => {
        setTypingUsers(prev => [...prev.filter(u => u !== data.userId), data.userId]);
      });

      webSocketService.on('typing_stop', (data) => {
        setTypingUsers(prev => prev.filter(u => u !== data.userId));
      });

      // General message event
      webSocketService.on('message', (message) => {
        setLastMessage(message);
      });

      // Store listeners for cleanup
      eventListenersRef.current.set('connected', true);
      eventListenersRef.current.set('disconnected', true);
      eventListenersRef.current.set('session_joined', true);
      eventListenersRef.current.set('user_joined', true);
      eventListenersRef.current.set('user_left', true);
      eventListenersRef.current.set('chat_message', true);
      eventListenersRef.current.set('typing_start', true);
      eventListenersRef.current.set('typing_stop', true);
      eventListenersRef.current.set('message', true);
    };

    setupEventListeners();

    // Cleanup event listeners on unmount
    return () => {
      eventListenersRef.current.forEach((_, eventType) => {
        webSocketService.off(eventType);
      });
    };
  }, []);

  // Connect to WebSocket
  const connect = useCallback((token, userId) => {
    setConnectionStatus('connecting');
    webSocketService.connect(token, userId);
  }, []);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    webSocketService.disconnect();
    setIsConnected(false);
    setConnectionStatus('disconnected');
    setSessionInfo(null);
    setParticipants([]);
    setChatMessages([]);
    setTypingUsers([]);
  }, []);

  // Join a session
  const joinSession = useCallback((sessionId, sessionOptions = {}) => {
    webSocketService.joinSession(sessionId, sessionOptions);
  }, []);

  // Leave current session
  const leaveSession = useCallback(() => {
    webSocketService.leaveSession();
    setSessionInfo(null);
    setParticipants([]);
    setChatMessages([]);
    setTypingUsers([]);
  }, []);

  // Send chat message
  const sendMessage = useCallback((message, messageType = 'text') => {
    webSocketService.sendChatMessage(message, messageType);
  }, []);

  // Share character
  const shareCharacter = useCallback((characterData) => {
    webSocketService.shareCharacter(characterData);
  }, []);

  // Update build
  const updateBuild = useCallback((buildId, updates) => {
    webSocketService.updateBuild(buildId, updates);
  }, []);

  // Set typing indicator
  const setTyping = useCallback((isTyping) => {
    webSocketService.setTyping(isTyping);
  }, []);

  // Share mod progress
  const shareModProgress = useCallback((progressData) => {
    webSocketService.shareModProgress(progressData);
  }, []);

  // Share file
  const shareFile = useCallback((fileInfo) => {
    webSocketService.shareFile(fileInfo);
  }, []);

  // Create note
  const createNote = useCallback((noteData) => {
    webSocketService.createNote(noteData);
  }, []);

  // Create vote
  const createVote = useCallback((voteData) => {
    webSocketService.createVote(voteData);
  }, []);

  // Cast vote
  const castVote = useCallback((voteId, selectedOption) => {
    webSocketService.castVote(voteId, selectedOption);
  }, []);

  // Add custom event listener
  const addEventListener = useCallback((eventType, callback) => {
    webSocketService.on(eventType, callback);
    eventListenersRef.current.set(eventType + '_custom', callback);
  }, []);

  // Remove custom event listener
  const removeEventListener = useCallback((eventType, callback) => {
    webSocketService.off(eventType, callback);
    eventListenersRef.current.delete(eventType + '_custom');
  }, []);

  // Get connection status
  const getConnectionStatus = useCallback(() => {
    return webSocketService.getStatus();
  }, []);

  return {
    // Connection state
    isConnected,
    connectionStatus,
    
    // Session state
    sessionInfo,
    participants,
    
    // Chat state
    chatMessages,
    typingUsers,
    lastMessage,
    
    // Connection methods
    connect,
    disconnect,
    
    // Session methods
    joinSession,
    leaveSession,
    
    // Communication methods
    sendMessage,
    shareCharacter,
    updateBuild,
    setTyping,
    shareModProgress,
    shareFile,
    createNote,
    createVote,
    castVote,
    
    // Event handling
    addEventListener,
    removeEventListener,
    
    // Utilities
    getConnectionStatus
  };
};

/**
 * Hook for character sharing functionality
 * @param {Object} character - Character data to share
 * @returns {Object} Character sharing methods
 */
export const useCharacterSharing = (character) => {
  const { shareCharacter, addEventListener, removeEventListener } = useWebSocket();
  const [sharedCharacters, setSharedCharacters] = useState([]);

  useEffect(() => {
    const handleCharacterShare = (data) => {
      setSharedCharacters(prev => {
        const filtered = prev.filter(c => c.id !== data.character.id);
        return [...filtered, data.character];
      });
    };

    addEventListener('character_share', handleCharacterShare);

    return () => {
      removeEventListener('character_share', handleCharacterShare);
    };
  }, [addEventListener, removeEventListener]);

  const shareCurrentCharacter = useCallback(() => {
    if (character) {
      shareCharacter(character);
    }
  }, [character, shareCharacter]);

  return {
    sharedCharacters,
    shareCurrentCharacter
  };
};

/**
 * Hook for mod installation progress sharing
 * @returns {Object} Mod progress sharing methods
 */
export const useModProgressSharing = () => {
  const { shareModProgress, addEventListener, removeEventListener } = useWebSocket();
  const [modProgress, setModProgress] = useState({});

  useEffect(() => {
    const handleModProgress = (data) => {
      setModProgress(prev => ({
        ...prev,
        [data.modId]: data
      }));
    };

    addEventListener('mod_progress', handleModProgress);

    return () => {
      removeEventListener('mod_progress', handleModProgress);
    };
  }, [addEventListener, removeEventListener]);

  const updateModProgress = useCallback((modId, progress, status, message) => {
    const progressData = {
      modId,
      progress,
      status,
      message,
      timestamp: new Date().toISOString()
    };

    shareModProgress(progressData);
  }, [shareModProgress]);

  return {
    modProgress,
    updateModProgress
  };
};

export default useWebSocket;