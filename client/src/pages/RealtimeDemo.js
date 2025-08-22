import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  TextField,
  Grid,
  Card,
  CardContent,
  Divider,
  Alert,
  Chip
} from '@mui/material';
import {
  CloudSync as CloudSyncIcon,
  Share as ShareIcon,
  Chat as ChatIcon,
  People as PeopleIcon
} from '@mui/icons-material';
import CollaborationPanel from '../components/realtime/CollaborationPanel';
import ModProgressTracker from '../components/realtime/ModProgressTracker';
import { useWebSocket, useModProgressSharing } from '../hooks/useWebSocket';

const RealtimeDemo = () => {
  const [sessionId, setSessionId] = useState('');
  const [demoSessionId, setDemoSessionId] = useState('demo-session-' + Date.now());
  const [isCollaborationVisible, setIsCollaborationVisible] = useState(true);
  const [isProgressVisible, setIsProgressVisible] = useState(true);
  
  const {
    isConnected,
    connectionStatus,
    connect,
    disconnect,
    joinSession,
    sendMessage,
    shareCharacter
  } = useWebSocket();

  const { updateModProgress } = useModProgressSharing();

  // Demo character data
  const demoCharacter = {
    id: 'demo-char-001',
    name: 'Aria Shadowblade',
    game: { system: 'Cyberpunk 2077' },
    appearance: { level: 25, race: 'Human', class: 'Netrunner' },
    stats: {
      primary: {
        intelligence: 18,
        reflexes: 14,
        technical: 16,
        body: 8,
        cool: 12
      }
    }
  };

  useEffect(() => {
    // Auto-connect with demo token
    const demoToken = 'demo-token-' + Date.now();
    const demoUserId = 'demo-user-' + Math.random().toString(36).substr(2, 9);
    
    if (!isConnected) {
      connect(demoToken, demoUserId);
    }
  }, [isConnected, connect]);

  const handleJoinSession = () => {
    if (sessionId.trim()) {
      joinSession(sessionId.trim());
      setDemoSessionId(sessionId.trim());
    }
  };

  const handleJoinDemoSession = () => {
    joinSession(demoSessionId);
  };

  const handleSendDemoMessage = () => {
    sendMessage('Hello from the demo! 👋');
  };

  const handleShareDemoCharacter = () => {
    shareCharacter(demoCharacter);
  };

  const handleSimulateModInstall = () => {
    const modName = 'Enhanced Graphics Mod';
    const modId = 'mod-' + Date.now();
    
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15 + 5;
      
      if (progress < 30) {
        updateModProgress(modId, progress, 'downloading', `Downloading ${modName}...`);
      } else if (progress < 60) {
        updateModProgress(modId, progress, 'extracting', `Extracting ${modName}...`);
      } else if (progress < 90) {
        updateModProgress(modId, progress, 'installing', `Installing ${modName}...`);
      } else {
        updateModProgress(modId, 100, 'completed', `${modName} installed successfully!`);
        clearInterval(interval);
      }
    }, 800);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Real-time Collaboration Demo
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          Test the live collaboration features of Chronicle RPG Companion
        </Typography>
      </Box>

      {/* Connection Status */}
      <Alert 
        severity={isConnected ? 'success' : 'warning'} 
        sx={{ mb: 3 }}
        icon={<CloudSyncIcon />}
      >
        WebSocket Status: {connectionStatus} 
        {isConnected && ' - Ready for real-time collaboration!'}
      </Alert>

      <Grid container spacing={3}>
        {/* Session Controls */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PeopleIcon color="primary" />
                Session Management
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <TextField
                  fullWidth
                  label="Session ID"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  placeholder="Enter session ID to join"
                  size="small"
                  sx={{ mb: 2 }}
                />
                <Button 
                  variant="contained" 
                  onClick={handleJoinSession}
                  disabled={!isConnected || !sessionId.trim()}
                  fullWidth
                  sx={{ mb: 1 }}
                >
                  Join Session
                </Button>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Demo Session: <Chip label={demoSessionId} size="small" />
                </Typography>
                <Button 
                  variant="outlined" 
                  onClick={handleJoinDemoSession}
                  disabled={!isConnected}
                  fullWidth
                >
                  Join Demo Session
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Demo Actions */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ShareIcon color="primary" />
                Demo Actions
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Button 
                  variant="contained" 
                  onClick={handleSendDemoMessage}
                  disabled={!isConnected}
                  startIcon={<ChatIcon />}
                >
                  Send Demo Message
                </Button>

                <Button 
                  variant="contained" 
                  onClick={handleShareDemoCharacter}
                  disabled={!isConnected}
                  startIcon={<ShareIcon />}
                  color="secondary"
                >
                  Share Demo Character
                </Button>

                <Button 
                  variant="contained" 
                  onClick={handleSimulateModInstall}
                  disabled={!isConnected}
                  startIcon={<CloudSyncIcon />}
                  color="success"
                >
                  Simulate Mod Installation
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Feature Overview */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Real-time Features
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <ChatIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Live Chat</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Real-time messaging with typing indicators
                    </Typography>
                  </Paper>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <ShareIcon color="secondary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Character Sharing</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Share character builds instantly
                    </Typography>
                  </Paper>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <CloudSyncIcon color="success" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Mod Progress</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Live mod installation tracking
                    </Typography>
                  </Paper>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <PeopleIcon color="warning" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Collaboration</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Multi-user session management
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Controls */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Panel Controls
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button 
                  variant={isCollaborationVisible ? "contained" : "outlined"}
                  onClick={() => setIsCollaborationVisible(!isCollaborationVisible)}
                >
                  {isCollaborationVisible ? 'Hide' : 'Show'} Collaboration Panel
                </Button>
                
                <Button 
                  variant={isProgressVisible ? "contained" : "outlined"}
                  onClick={() => setIsProgressVisible(!isProgressVisible)}
                >
                  {isProgressVisible ? 'Hide' : 'Show'} Progress Tracker
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Real-time Components */}
      <CollaborationPanel
        character={demoCharacter}
        sessionId={demoSessionId}
        isVisible={isCollaborationVisible}
        onSessionJoin={(id) => console.log('Joined session:', id)}
        onSessionLeave={(id) => console.log('Left session:', id)}
      />

      <ModProgressTracker
        isVisible={isProgressVisible}
        sessionId={demoSessionId}
      />
    </Container>
  );
};

export default RealtimeDemo;