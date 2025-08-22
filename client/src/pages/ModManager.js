import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  Button,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Switch,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
  LinearProgress,
  Avatar,
  CardActions,
  CardMedia,
  Rating,
  Badge,
  Tooltip,
  IconButton,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Fab,
  Snackbar,
  MenuItem
} from '@mui/material';
import {
  Add as AddIcon,
  Download as DownloadIcon,
  Gamepad as GamepadIcon,
  Folder as FolderIcon,
  Search as SearchIcon,
  TrendingUp as TrendingIcon,
  Star as StarIcon,
  Warning as WarningIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  ExpandMore as ExpandMoreIcon,
  AutoAwesome as AutoAwesomeIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon,
  CloudDownload as CloudDownloadIcon,
  Refresh as RefreshIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Stop as StopIcon,
  Queue as QueueIcon,
  History as HistoryIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const ModManager = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(0);
  const [games, setGames] = useState([]);
  const [detectedGames, setDetectedGames] = useState([]);
  const [mods, setMods] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedGame, setSelectedGame] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [trendingMods, setTrendingMods] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [installationQueue, setInstallationQueue] = useState([]);
  const [activeInstallations, setActiveInstallations] = useState([]);
  
  // Dialog states
  const [installDialogOpen, setInstallDialogOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [selectedModFile, setSelectedModFile] = useState(null);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileDescription, setNewProfileDescription] = useState('');
  const [modAnalysis, setModAnalysis] = useState(null);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarType, setSnackbarType] = useState('success');

  useEffect(() => {
    fetchGames();
    fetchTrendingMods();
    fetchInstallationQueue();
  }, []);

  useEffect(() => {
    if (selectedGame) {
      fetchMods(selectedGame._id);
      fetchRecommendations(selectedGame._id);
      fetchProfiles(selectedGame._id);
    }
  }, [selectedGame]);

  const fetchGames = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/mods/games');
      
      if (response.ok) {
        const gamesData = await response.json();
        setGames(gamesData);
        if (gamesData.length > 0) {
          setSelectedGame(gamesData[0]);
        }
      } else {
        throw new Error('Failed to fetch games');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const detectGames = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/mods/games/detect');
      
      if (response.ok) {
        const detected = await response.json();
        setDetectedGames(detected);
        showNotification('Games detected successfully!', 'success');
      } else {
        throw new Error('Failed to detect games');
      }
    } catch (error) {
      setError(error.message);
      showNotification('Failed to detect games', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchMods = async (gameId) => {
    if (!gameId) return;
    
    try {
      const response = await fetch(`/api/mods/games/${gameId}/mods`);
      
      if (response.ok) {
        const modsData = await response.json();
        setMods(modsData);
      } else {
        throw new Error('Failed to fetch mods');
      }
    } catch (error) {
      setError(error.message);
    }
  };

  const fetchProfiles = async (gameId) => {
    if (!gameId) return;
    
    try {
      const response = await fetch(`/api/mods/games/${gameId}/profiles`);
      
      if (response.ok) {
        const profilesData = await response.json();
        setProfiles(profilesData);
      } else {
        throw new Error('Failed to fetch profiles');
      }
    } catch (error) {
      setError(error.message);
    }
  };

  const fetchTrendingMods = async () => {
    try {
      const response = await fetch('/api/mods/trending');
      if (response.ok) {
        const trending = await response.json();
        setTrendingMods(trending);
      }
    } catch (error) {
      console.error('Failed to fetch trending mods:', error);
    }
  };

  const fetchRecommendations = async (gameId) => {
    if (!gameId) return;
    
    try {
      const response = await fetch(`/api/mods/games/${gameId}/recommendations`);
      if (response.ok) {
        const recs = await response.json();
        setRecommendations(recs);
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
    }
  };

  const fetchInstallationQueue = async () => {
    try {
      const response = await fetch('/api/mods/installation-queue');
      if (response.ok) {
        const queue = await response.json();
        setInstallationQueue(queue);
      }
    } catch (error) {
      console.error('Failed to fetch installation queue:', error);
    }
  };

  const searchMods = async (query) => {
    if (!query.trim()) return;
    
    try {
      const response = await fetch(`/api/mods/search?q=${encodeURIComponent(query)}&game=${selectedGame?.slug || ''}`);
      if (response.ok) {
        const searchResults = await response.json();
        setMods(searchResults);
      }
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const analyzeMod = async (modFile) => {
    if (!selectedGame || !modFile) return;
    
    try {
      const formData = new FormData();
      formData.append('modFile', modFile);
      formData.append('gameId', selectedGame._id);
      
      const response = await fetch('/api/mods/analyze-compatibility', {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        const analysis = await response.json();
        setModAnalysis(analysis);
        return analysis;
      } else {
        throw new Error('Analysis failed');
      }
    } catch (error) {
      console.error('Mod analysis failed:', error);
      throw error;
    }
  };

  const installMod = async (modSource, options = {}) => {
    if (!selectedGame) return;
    
    try {
      const defaultOptions = {
        autoResolveDependencies: true,
        createBackup: true,
        backgroundInstall: true,
        priority: 'normal'
      };
      
      const installOptions = { ...defaultOptions, ...options };
      
      let response;
      if (modSource.type === 'file') {
        const formData = new FormData();
        formData.append('modFile', modSource.file);
        formData.append('gameId', selectedGame._id);
        formData.append('options', JSON.stringify(installOptions));
        
        response = await fetch('/api/mods/games/install', {
          method: 'POST',
          body: formData
        });
      } else if (modSource.type === 'repository') {
        response = await fetch('/api/mods/games/install-from-repo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameId: selectedGame._id,
            repoKey: modSource.repo,
            modId: modSource.modId,
            options: installOptions
          })
        });
      }
      
      if (response?.ok) {
        const result = await response.json();
        showNotification('Mod queued for installation!', 'success');
        fetchInstallationQueue();
        return result;
      } else {
        throw new Error('Installation failed');
      }
    } catch (error) {
      console.error('Installation failed:', error);
      showNotification('Installation failed: ' + error.message, 'error');
      throw error;
    }
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    setSelectedModFile(file);
    setInstallDialogOpen(true);
    
    try {
      const analysis = await analyzeMod(file);
      setModAnalysis(analysis);
    } catch (error) {
      setModAnalysis({ error: error.message });
    }
  };

  const handleInstall = async () => {
    if (!selectedModFile || !modAnalysis) return;
    
    try {
      await installMod({
        type: 'file',
        file: selectedModFile
      });
      
      setInstallDialogOpen(false);
      setSelectedModFile(null);
      setModAnalysis(null);
    } catch (error) {
      console.error('Installation failed:', error);
    }
  };

  const showNotification = (message, type = 'success') => {
    setSnackbarMessage(message);
    setSnackbarType(type);
    setShowSnackbar(true);
  };

  const getRiskLevelColor = (riskLevel) => {
    switch (riskLevel?.toLowerCase()) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'error';
      default: return 'default';
    }
  };

  const getCompatibilityIcon = (compatibility) => {
    switch (compatibility?.toLowerCase()) {
      case 'compatible': return <CheckIcon color="success" />;
      case 'incompatible': return <ErrorIcon color="error" />;
      case 'unknown': return <InfoIcon color="info" />;
      default: return <InfoIcon color="info" />;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          🚀 Revolutionary Mod Manager
        </Typography>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Zero-Friction Modding Experience • AI-Powered Intelligence • One-Click Installation
        </Typography>
        
        {/* Game Selection */}
        <Box sx={{ mt: 3, display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            select
            label="Select Game"
            value={selectedGame?._id || ''}
            onChange={(e) => {
              const game = games.find(g => g._id === e.target.value);
              setSelectedGame(game);
            }}
            sx={{ minWidth: 200 }}
          >
            {games.map((game) => (
              <MenuItem key={game._id} value={game._id}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <GamepadIcon />
                  {game.name}
                </Box>
              </MenuItem>
            ))}
          </TextField>
          
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={detectGames}
          >
            Detect Games
          </Button>
        </Box>
      </Box>

      {/* Main Content Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab label="🎯 Smart Discovery" />
          <Tab label="⚡ One-Click Install" />
          <Tab label="🧠 AI Recommendations" />
          <Tab label="📊 Mod Profiles" />
          <Tab label="🔄 Installation Queue" />
          <Tab label="⚙️ Settings" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Box>
          {/* Search Bar */}
          <Box sx={{ mb: 3 }}>
            <TextField
              fullWidth
              placeholder="Search mods across all repositories (Nexus, Steam Workshop, ModDB, GitHub)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchMods(searchQuery)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                endAdornment: (
                  <Button
                    variant="contained"
                    onClick={() => searchMods(searchQuery)}
                    sx={{ ml: 1 }}
                  >
                    Search
                  </Button>
                )
              }}
              sx={{ mb: 2 }}
            />
            
            <Typography variant="body2" color="text.secondary">
              🔍 Search across Nexus, Steam Workshop, ModDB, GitHub, and more repositories simultaneously
            </Typography>
          </Box>

          {/* Trending Mods */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TrendingIcon color="primary" />
              Trending Mods
            </Typography>
            <Grid container spacing={3}>
              {trendingMods.slice(0, 6).map((mod) => (
                <Grid item xs={12} sm={6} md={4} key={mod.id}>
                  <Card sx={{ height: '100%', position: 'relative' }}>
                    <CardMedia
                      component="img"
                      height="140"
                      image={mod.image || '/default-mod-image.jpg'}
                      alt={mod.name}
                    />
                    <CardContent>
                      <Typography variant="h6" gutterBottom noWrap>
                        {mod.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {mod.description?.substring(0, 100)}...
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Rating value={mod.rating || 0} readOnly size="small" />
                        <Typography variant="body2" color="text.secondary">
                          ({mod.downloads || 0} downloads)
                        </Typography>
                      </Box>
                      <Button
                        variant="contained"
                        startIcon={<DownloadIcon />}
                        fullWidth
                        onClick={() => installMod({
                          type: 'repository',
                          repo: mod.repository,
                          modId: mod.id
                        })}
                      >
                        One-Click Install
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Search Results */}
          {mods.length > 0 && (
            <Box>
              <Typography variant="h5" gutterBottom>
                Search Results ({mods.length})
              </Typography>
              <Grid container spacing={3}>
                {mods.map((mod) => (
                  <Grid item xs={12} sm={6} md={4} key={mod._id || mod.id}>
                    <Card sx={{ height: '100%' }}>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          {mod.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          {mod.description}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                          <Chip
                            label={mod.compatibility || 'Unknown'}
                            color={mod.compatibility === 'Compatible' ? 'success' : 'default'}
                            size="small"
                          />
                          <Chip
                            label={mod.riskLevel || 'Unknown'}
                            color={getRiskLevelColor(mod.riskLevel)}
                            size="small"
                          />
                        </Box>
                        <Button
                          variant="contained"
                          startIcon={<DownloadIcon />}
                          fullWidth
                          onClick={() => installMod({
                            type: 'repository',
                            repo: mod.repository,
                            modId: mod.id
                          })}
                        >
                          Install
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Box>
      )}

      {activeTab === 1 && (
        <Box>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AutoAwesomeIcon color="primary" />
            One-Click Installation
          </Typography>
          
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Simply drag & drop mod files or click to browse. Our AI will automatically analyze compatibility, 
            resolve dependencies, and install everything safely in the background.
          </Typography>

          {/* File Upload Area */}
          <Card sx={{ p: 4, textAlign: 'center', border: '2px dashed', borderColor: 'primary.main' }}>
            <input
              type="file"
              accept=".zip,.rar,.7z,.mod"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
              id="mod-file-input"
            />
            <label htmlFor="mod-file-input">
              <Box sx={{ cursor: 'pointer' }}>
                <CloudDownloadIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Drop mod files here or click to browse
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Supports ZIP, RAR, 7Z, and MOD files
                </Typography>
                <Button
                  variant="contained"
                  component="span"
                  sx={{ mt: 2 }}
                >
                  Select Mod File
                </Button>
              </Box>
            </label>
          </Card>

          {/* Installation Progress */}
          {activeInstallations.length > 0 && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" gutterBottom>
                Active Installations
              </Typography>
              {activeInstallations.map((install) => (
                <Card key={install.id} sx={{ mb: 2, p: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <CircularProgress size={24} />
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body1">{install.modName}</Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={install.progress || 0} 
                        sx={{ mt: 1 }}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {install.progress || 0}%
                    </Typography>
                  </Box>
                </Card>
              ))}
            </Box>
          )}
        </Box>
      )}

      {activeTab === 2 && (
        <Box>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AutoAwesomeIcon color="primary" />
            AI-Powered Recommendations
          </Typography>
          
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Our AI analyzes your current mod setup and suggests the perfect mods to enhance your gaming experience.
          </Typography>

          {recommendations.length > 0 ? (
            <Grid container spacing={3}>
              {recommendations.map((rec) => (
                <Grid item xs={12} sm={6} md={4} key={rec.id}>
                  <Card sx={{ height: '100%' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <StarIcon color="warning" />
                        <Typography variant="h6">AI Recommended</Typography>
                      </Box>
                      <Typography variant="h6" gutterBottom>
                        {rec.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {rec.reason}
                      </Typography>
                      <Box sx={{ mb: 2 }}>
                        <Chip
                          label={`${rec.compatibilityScore}% Compatible`}
                          color={rec.compatibilityScore > 80 ? 'success' : 'warning'}
                          size="small"
                        />
                      </Box>
                      <Button
                        variant="contained"
                        startIcon={<DownloadIcon />}
                        fullWidth
                        onClick={() => installMod({
                          type: 'repository',
                          repo: rec.repository,
                          modId: rec.id
                        })}
                      >
                        Install Recommended
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" color="text.secondary">
                No recommendations yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Install some mods first to get personalized AI recommendations
              </Typography>
            </Box>
          )}
        </Box>
      )}

      {activeTab === 3 && (
        <Box>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <FolderIcon color="primary" />
            Mod Profiles
          </Typography>
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="body1" color="text.secondary">
              Create and switch between different mod configurations for different playthroughs
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setProfileDialogOpen(true)}
            >
              Create Profile
            </Button>
          </Box>

          <Grid container spacing={3}>
            {profiles.map((profile) => (
              <Grid item xs={12} sm={6} md={4} key={profile._id}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      {profile.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {profile.description}
                    </Typography>
                    <Box sx={{ mb: 2 }}>
                      <Chip
                        label={`${profile.mods?.length || 0} mods`}
                        size="small"
                      />
                      <Chip
                        label={profile.isActive ? 'Active' : 'Inactive'}
                        color={profile.isActive ? 'success' : 'default'}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {/* Activate profile */}}
                        disabled={profile.isActive}
                      >
                        Activate
                      </Button>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {/* Backup profile */}}
                      >
                        Backup
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {activeTab === 4 && (
        <Box>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <QueueIcon color="primary" />
            Installation Queue
          </Typography>
          
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Monitor and manage your mod installations in real-time
          </Typography>

          {installationQueue.length > 0 ? (
            <List>
              {installationQueue.map((item) => (
                <Card key={item.id} sx={{ mb: 2 }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box>
                        <Typography variant="h6">{item.modName}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          Priority: {item.priority} • Status: {item.status}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        {item.status === 'queued' && (
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<PlayIcon />}
                          >
                            Start
                          </Button>
                        )}
                        {item.status === 'installing' && (
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<PauseIcon />}
                          >
                            Pause
                          </Button>
                        )}
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<StopIcon />}
                          color="error"
                        >
                          Cancel
                        </Button>
                      </Box>
                    </Box>
                    {item.progress !== undefined && (
                      <LinearProgress 
                        variant="determinate" 
                        value={item.progress} 
                        sx={{ mt: 2 }}
                      />
                    )}
                  </CardContent>
                </Card>
              ))}
            </List>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" color="text.secondary">
                No mods in queue
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Start installing mods to see them here
              </Typography>
            </Box>
          )}
        </Box>
      )}

      {activeTab === 5 && (
        <Box>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SettingsIcon color="primary" />
            Settings
          </Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Installation Preferences
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Auto-resolve dependencies</Typography>
                      <Switch defaultChecked />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Create backups before installation</Typography>
                      <Switch defaultChecked />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Background installation</Typography>
                      <Switch defaultChecked />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Auto-update mods</Typography>
                      <Switch />
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    AI Intelligence
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Conflict prediction</Typography>
                      <Switch defaultChecked />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Smart recommendations</Typography>
                      <Switch defaultChecked />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Auto-patching</Typography>
                      <Switch />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography>Community learning</Typography>
                      <Switch defaultChecked />
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* Installation Dialog */}
      <Dialog 
        open={installDialogOpen} 
        onClose={() => setInstallDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SecurityIcon color="primary" />
            Smart Installation Analysis
          </Box>
        </DialogTitle>
        <DialogContent>
          {modAnalysis ? (
            <Box>
              {modAnalysis.error ? (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {modAnalysis.error}
                </Alert>
              ) : (
                <>
                  <Typography variant="h6" gutterBottom>
                    {modAnalysis.name || 'Mod Analysis'}
                  </Typography>
                  
                  <Grid container spacing={3} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        {getCompatibilityIcon(modAnalysis.compatibility)}
                        <Typography variant="body1">
                          Compatibility: {modAnalysis.compatibility}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Chip
                        label={`Risk: ${modAnalysis.riskLevel}`}
                        color={getRiskLevelColor(modAnalysis.riskLevel)}
                        size="small"
                      />
                    </Grid>
                  </Grid>

                  {modAnalysis.warnings?.length > 0 && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Warnings:
                      </Typography>
                      <ul style={{ margin: 0, paddingLeft: '20px' }}>
                        {modAnalysis.warnings.map((warning, index) => (
                          <li key={index}>{warning}</li>
                        ))}
                      </ul>
                    </Alert>
                  )}

                  {modAnalysis.conflicts?.length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Potential Conflicts:
                      </Typography>
                      <ul style={{ margin: 0, paddingLeft: '20px' }}>
                        {modAnalysis.conflicts.map((conflict, index) => (
                          <li key={index}>{conflict.description}</li>
                        ))}
                      </ul>
                    </Alert>
                  )}

                  {modAnalysis.dependencies?.length > 0 && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Dependencies:
                      </Typography>
                      <ul style={{ margin: 0, paddingLeft: '20px' }}>
                        {modAnalysis.dependencies.map((dep, index) => (
                          <li key={index}>{dep.name} - {dep.status}</li>
                        ))}
                      </ul>
                    </Alert>
                  )}

                  <Typography variant="body2" color="text.secondary">
                    Estimated installation time: {modAnalysis.estimatedInstallTime}
                  </Typography>
                </>
              )}
            </Box>
          ) : (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInstallDialogOpen(false)}>
            Cancel
          </Button>
          {modAnalysis && !modAnalysis.error && (
            <Button
              variant="contained"
              onClick={handleInstall}
              startIcon={<DownloadIcon />}
            >
              Install Mod
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Profile Dialog */}
      <Dialog 
        open={profileDialogOpen} 
        onClose={() => setProfileDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Create New Mod Profile</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Profile Name"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            label="Description"
            value={newProfileDescription}
            onChange={(e) => setNewProfileDescription(e.target.value)}
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProfileDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            Create Profile
          </Button>
        </DialogActions>
      </Dialog>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="add"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setInstallDialogOpen(true)}
      >
        <AddIcon />
      </Fab>

      {/* Snackbar */}
      <Snackbar
        open={showSnackbar}
        autoHideDuration={6000}
        onClose={() => setShowSnackbar(false)}
      >
        <Alert 
          onClose={() => setShowSnackbar(false)} 
          severity={snackbarType}
          sx={{ width: '100%' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ModManager;
