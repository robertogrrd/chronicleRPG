import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Collapse,
  IconButton,
  Alert
} from '@mui/material';
import {
  Download as DownloadIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  CloudSync as CloudSyncIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';
import { useModProgressSharing } from '../../hooks/useWebSocket';

const ModProgressTracker = ({ isVisible = true, sessionId }) => {
  const { modProgress, updateModProgress } = useModProgressSharing();
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeInstalls, setActiveInstalls] = useState([]);

  // Track active installations
  useEffect(() => {
    const active = Object.values(modProgress).filter(
      progress => progress.status === 'installing' || progress.status === 'downloading'
    );
    setActiveInstalls(active);
  }, [modProgress]);

  // Simulate mod installation progress (for demo)
  const simulateModInstallation = (modName, modId) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 20;
      
      if (progress < 30) {
        updateModProgress(modId, progress, 'downloading', `Downloading ${modName}...`);
      } else if (progress < 70) {
        updateModProgress(modId, progress, 'extracting', `Extracting ${modName}...`);
      } else if (progress < 90) {
        updateModProgress(modId, progress, 'installing', `Installing ${modName}...`);
      } else {
        updateModProgress(modId, 100, 'completed', `${modName} installed successfully`);
        clearInterval(interval);
      }
    }, 500);

    return () => clearInterval(interval);
  };

  // Get status icon
  const getStatusIcon = (status) => {
    switch (status) {
      case 'downloading':
      case 'extracting':
      case 'installing':
        return <DownloadIcon color="primary" />;
      case 'completed':
        return <CheckCircleIcon color="success" />;
      case 'error':
        return <ErrorIcon color="error" />;
      case 'warning':
        return <WarningIcon color="warning" />;
      default:
        return <CloudSyncIcon />;
    }
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'downloading':
      case 'extracting':
      case 'installing':
        return 'primary';
      case 'completed':
        return 'success';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      default:
        return 'default';
    }
  };

  // Get progress bar color
  const getProgressColor = (status) => {
    switch (status) {
      case 'downloading':
        return 'info';
      case 'extracting':
        return 'warning';
      case 'installing':
        return 'primary';
      case 'completed':
        return 'success';
      case 'error':
        return 'error';
      default:
        return 'primary';
    }
  };

  if (!isVisible || Object.keys(modProgress).length === 0) {
    return null;
  }

  return (
    <Paper
      elevation={2}
      sx={{
        position: 'fixed',
        top: 20,
        right: 20,
        width: 400,
        maxHeight: 300,
        zIndex: 1000,
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        border: '1px solid rgba(124, 58, 237, 0.3)'
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid rgba(124, 58, 237, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer'
        }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CloudSyncIcon color="primary" />
          <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 600 }}>
            Mod Progress
          </Typography>
          <Chip
            size="small"
            label={`${activeInstalls.length} active`}
            color={activeInstalls.length > 0 ? 'primary' : 'default'}
            variant="outlined"
          />
        </Box>
        <IconButton size="small">
          {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>

      {/* Content */}
      <Collapse in={isExpanded}>
        <Box sx={{ maxHeight: 200, overflow: 'auto' }}>
          {activeInstalls.length > 0 && (
            <Alert severity="info" sx={{ m: 1, py: 0.5 }}>
              Real-time mod installation progress shared with session participants
            </Alert>
          )}

          <List dense>
            {Object.values(modProgress)
              .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
              .map((progress) => (
                <ListItem key={progress.modId} sx={{ py: 1 }}>
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    {getStatusIcon(progress.status)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {progress.modId}
                        </Typography>
                        <Chip
                          size="small"
                          label={progress.status}
                          color={getStatusColor(progress.status)}
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {progress.message}
                        </Typography>
                        {progress.status !== 'completed' && progress.status !== 'error' && (
                          <Box sx={{ mt: 0.5 }}>
                            <LinearProgress
                              variant="determinate"
                              value={progress.progress || 0}
                              color={getProgressColor(progress.status)}
                              sx={{
                                height: 4,
                                borderRadius: 2,
                                backgroundColor: 'rgba(124, 58, 237, 0.1)'
                              }}
                            />
                            <Typography variant="caption" sx={{ mt: 0.5, display: 'block' }}>
                              {Math.round(progress.progress || 0)}%
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    }
                  />
                </ListItem>
              ))}

            {Object.keys(modProgress).length === 0 && (
              <ListItem>
                <ListItemText
                  primary="No mod installations"
                  secondary="Progress will appear here when mods are being installed"
                />
              </ListItem>
            )}
          </List>
        </Box>
      </Collapse>
    </Paper>
  );
};

export default ModProgressTracker;