import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Divider,
  IconButton,
  Badge,
  Tooltip,
  Tab,
  Tabs,
  Alert,
  Collapse
} from '@mui/material';
import {
  Send as SendIcon,
  People as PeopleIcon,
  Share as ShareIcon,
  CloudSync as SyncIcon,
  Notifications as NotificationsIcon,
  Close as CloseIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon
} from '@mui/icons-material';
import { useWebSocket, useCharacterSharing } from '../../hooks/useWebSocket';

const CollaborationPanel = ({ 
  character, 
  sessionId, 
  onSessionJoin, 
  onSessionLeave,
  isVisible = true 
}) => {
  const [tabValue, setTabValue] = useState(0);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const chatEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const {
    isConnected,
    connectionStatus,
    sessionInfo,
    participants,
    chatMessages,
    typingUsers,
    joinSession,
    leaveSession,
    sendMessage,
    setTyping,
    addEventListener,
    removeEventListener
  } = useWebSocket();

  const { sharedCharacters, shareCurrentCharacter } = useCharacterSharing(character);

  // Auto-scroll to latest chat message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Handle session joining
  useEffect(() => {
    if (sessionId && isConnected) {
      joinSession(sessionId, {
        features: ['Real-time Chat', 'Character Sharing', 'Collaborative Building'],
        metadata: { gameSystem: character?.game?.system || 'Unknown' }
      });
      
      if (onSessionJoin) {
        onSessionJoin(sessionId);
      }
    }

    return () => {
      if (sessionId) {
        leaveSession();
        if (onSessionLeave) {
          onSessionLeave(sessionId);
        }
      }
    };
  }, [sessionId, isConnected]);

  // Set up event listeners for notifications
  useEffect(() => {
    const handleUserJoined = (data) => {
      addNotification(`${data.userId} joined the session`, 'info');
      playNotificationSound();
    };

    const handleUserLeft = (data) => {
      addNotification(`${data.userId} left the session`, 'info');
    };

    const handleCharacterShare = (data) => {
      addNotification(`${data.userId} shared a character`, 'success');
      playNotificationSound();
    };

    const handleBuildUpdate = (data) => {
      addNotification(`${data.userId} updated a build`, 'info');
    };

    addEventListener('user_joined', handleUserJoined);
    addEventListener('user_left', handleUserLeft);
    addEventListener('character_share', handleCharacterShare);
    addEventListener('build_updated', handleBuildUpdate);

    return () => {
      removeEventListener('user_joined', handleUserJoined);
      removeEventListener('user_left', handleUserLeft);
      removeEventListener('character_share', handleCharacterShare);
      removeEventListener('build_updated', handleBuildUpdate);
    };
  }, [addEventListener, removeEventListener]);

  // Add notification
  const addNotification = (message, severity = 'info') => {
    const notification = {
      id: Date.now(),
      message,
      severity,
      timestamp: new Date()
    };
    
    setNotifications(prev => [...prev.slice(-4), notification]);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
    }, 5000);
  };

  // Play notification sound
  const playNotificationSound = () => {
    if (soundEnabled) {
      // Create a simple notification sound
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    }
  };

  // Handle message send
  const handleSendMessage = () => {
    if (message.trim() && isConnected) {
      sendMessage(message.trim());
      setMessage('');
      handleTypingStop();
    }
  };

  // Handle typing start
  const handleTypingStart = () => {
    if (!isTyping) {
      setIsTyping(true);
      setTyping(true);
    }

    // Reset typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  };

  // Handle typing stop
  const handleTypingStop = () => {
    if (isTyping) {
      setIsTyping(false);
      setTyping(false);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  };

  // Handle key press in message input
  const handleKeyPress = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    } else {
      handleTypingStart();
    }
  };

  // Remove notification
  const removeNotification = (notificationId) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  if (!isVisible) {
    return null;
  }

  return (
    <Paper
      elevation={3}
      sx={{
        width: 350,
        height: 500,
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 1000,
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        border: '1px solid rgba(124, 58, 237, 0.3)'
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: '1px solid rgba(124, 58, 237, 0.2)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 600 }}>
            Collaboration
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title={soundEnabled ? 'Disable sounds' : 'Enable sounds'}>
              <IconButton
                size="small"
                onClick={() => setSoundEnabled(!soundEnabled)}
                sx={{ color: soundEnabled ? 'primary.main' : 'text.secondary' }}
              >
                {soundEnabled ? <VolumeUpIcon /> : <VolumeOffIcon />}
              </IconButton>
            </Tooltip>
            <Chip
              size="small"
              label={connectionStatus}
              color={isConnected ? 'success' : 'error'}
              variant="outlined"
            />
          </Box>
        </Box>

        {sessionInfo && (
          <Typography variant="caption" sx={{ color: 'text.secondary', mt: 1, display: 'block' }}>
            Session: {sessionInfo.sessionId} • {participants.length} participants
          </Typography>
        )}
      </Box>

      {/* Notifications */}
      <Box sx={{ position: 'absolute', top: -10, left: 10, right: 10, zIndex: 1001 }}>
        {notifications.map((notification) => (
          <Collapse key={notification.id} in={true}>
            <Alert
              severity={notification.severity}
              size="small"
              sx={{ mb: 1 }}
              action={
                <IconButton
                  size="small"
                  onClick={() => removeNotification(notification.id)}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              }
            >
              {notification.message}
            </Alert>
          </Collapse>
        ))}
      </Box>

      {/* Tabs */}
      <Tabs
        value={tabValue}
        onChange={(e, newValue) => setTabValue(newValue)}
        variant="fullWidth"
        sx={{ borderBottom: '1px solid rgba(124, 58, 237, 0.2)' }}
      >
        <Tab label="Chat" />
        <Tab 
          label={
            <Badge badgeContent={participants.length} color="primary">
              Participants
            </Badge>
          }
        />
        <Tab label="Share" />
      </Tabs>

      {/* Tab Content */}
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        {/* Chat Tab */}
        {tabValue === 0 && (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Messages */}
            <Box sx={{ flex: 1, overflow: 'auto', p: 1 }}>
              <List dense>
                {chatMessages.map((msg, index) => (
                  <ListItem key={index} sx={{ py: 0.5 }}>
                    <ListItemAvatar>
                      <Avatar sx={{ width: 32, height: 32, backgroundColor: 'primary.main' }}>
                        {msg.userId?.charAt(0)?.toUpperCase() || 'A'}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {msg.userId}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="body2" sx={{ color: 'text.primary' }}>
                          {msg.message}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
                
                {/* Typing indicators */}
                {typingUsers.length > 0 && (
                  <ListItem>
                    <ListItemText
                      secondary={
                        <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>
                          {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                        </Typography>
                      }
                    />
                  </ListItem>
                )}
                
                <div ref={chatEndRef} />
              </List>
            </Box>

            {/* Message Input */}
            <Box sx={{ p: 1, borderTop: '1px solid rgba(124, 58, 237, 0.2)' }}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Type a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={!isConnected}
                  multiline
                  maxRows={3}
                />
                <Button
                  variant="contained"
                  size="small"
                  onClick={handleSendMessage}
                  disabled={!message.trim() || !isConnected}
                  sx={{ minWidth: 'auto', px: 2 }}
                >
                  <SendIcon fontSize="small" />
                </Button>
              </Box>
            </Box>
          </Box>
        )}

        {/* Participants Tab */}
        {tabValue === 1 && (
          <Box sx={{ p: 1 }}>
            <List dense>
              {participants.map((participant) => (
                <ListItem key={participant}>
                  <ListItemAvatar>
                    <Avatar sx={{ width: 32, height: 32, backgroundColor: 'secondary.main' }}>
                      <PeopleIcon fontSize="small" />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={participant}
                    secondary="Online"
                  />
                </ListItem>
              ))}
              
              {participants.length === 0 && (
                <ListItem>
                  <ListItemText
                    primary="No participants"
                    secondary="Join a session to collaborate"
                  />
                </ListItem>
              )}
            </List>
          </Box>
        )}

        {/* Share Tab */}
        {tabValue === 2 && (
          <Box sx={{ p: 2 }}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<ShareIcon />}
              onClick={shareCurrentCharacter}
              disabled={!character || !isConnected}
              sx={{ mb: 2 }}
            >
              Share Current Character
            </Button>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Shared Characters ({sharedCharacters.length})
            </Typography>

            <List dense>
              {sharedCharacters.map((char) => (
                <ListItem key={char.id}>
                  <ListItemAvatar>
                    <Avatar sx={{ width: 32, height: 32 }}>
                      {char.name?.charAt(0)?.toUpperCase() || 'C'}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={char.name}
                    secondary={`${char.game?.system || 'Unknown'} • Level ${char.appearance?.level || 1}`}
                  />
                </ListItem>
              ))}
              
              {sharedCharacters.length === 0 && (
                <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
                  No characters shared yet
                </Typography>
              )}
            </List>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default CollaborationPanel;