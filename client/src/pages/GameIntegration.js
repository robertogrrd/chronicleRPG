import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Alert,
  CircularProgress,
  Paper,
  Tabs,
  Tab,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Avatar,
  IconButton,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
  Badge
} from '@mui/material';
import {
  IntegrationInstructions,
  Api,
  Gamepad,
  Settings,
  Save,
  Refresh,
  PlayArrow,
  Stop,
  CheckCircle,
  Error,
  Warning,
  Info,
  Download,
  Upload,
  Code,
  DataUsage,
  Security,
  Speed,
  Cloud,
  Storage,
  Sync,
  Webhook,
  Router,
  Database,
  StorageOutlined,
  CloudQueue,
  LocalOffer,
  TrendingUp
} from '@mui/icons-material';
import axios from 'axios';

const GameIntegration = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [integrations, setIntegrations] = useState([]);
  const [apiKeys, setApiKeys] = useState([]);
  const [message, setMessage] = useState('');

  // Integration Configuration
  const [integrationConfig, setIntegrationConfig] = useState({
    autoSync: true,
    realTimeUpdates: true,
    dataBackup: true,
    apiRateLimit: 'standard',
    securityLevel: 'high',
    syncFrequency: 'hourly',
    includeMetadata: true,
    includeAssets: false,
    includeMods: true
  });

  const supportedGames = [
    'Cyberpunk 2077',
    'The Witcher 3',
    'Elden Ring',
    'Baldur\'s Gate 3',
    'Divinity: Original Sin 2',
    'Pathfinder: Wrath of the Righteous',
    'Pillars of Eternity',
    'Dragon Age: Inquisition',
    'Mass Effect Legendary Edition',
    'Fallout 4',
    'Skyrim',
    'Custom Game'
  ];

  const apiRateLimits = [
    { value: 'low', label: 'Low (100 req/hour)', color: 'success' },
    { value: 'standard', label: 'Standard (1000 req/hour)', color: 'primary' },
    { value: 'high', label: 'High (5000 req/hour)', color: 'warning' },
    { value: 'unlimited', label: 'Unlimited', color: 'error' }
  ];

  const securityLevels = [
    { value: 'basic', label: 'Basic', color: 'default' },
    { value: 'standard', label: 'Standard', color: 'primary' },
    { value: 'high', label: 'High', color: 'warning' },
    { value: 'enterprise', label: 'Enterprise', color: 'error' }
  ];

  const syncFrequencies = [
    { value: 'realtime', label: 'Real-time', color: 'success' },
    { value: 'hourly', label: 'Hourly', color: 'primary' },
    { value: 'daily', label: 'Daily', color: 'warning' },
    { value: 'weekly', label: 'Weekly', color: 'default' }
  ];

  useEffect(() => {
    loadIntegrations();
    loadApiKeys();
  }, []);

  const loadIntegrations = async () => {
    try {
      const response = await axios.get('/api/integrations');
      setIntegrations(response.data.integrations || []);
    } catch (error) {
      console.error('Failed to load integrations:', error);
    }
  };

  const loadApiKeys = async () => {
    try {
      const response = await axios.get('/api/integrations/api-keys');
      setApiKeys(response.data.apiKeys || []);
    } catch (error) {
      console.error('Failed to load API keys:', error);
    }
  };

  const connectGame = async (gameName) => {
    setConnecting(true);
    setMessage('');
    
    try {
      const response = await axios.post('/api/integrations/connect', {
        game: gameName,
        config: integrationConfig
      });
      
      const newIntegration = response.data.integration;
      setIntegrations(prev => [newIntegration, ...prev]);
      setMessage(`🎉 Successfully connected to ${gameName}!`);
      
    } catch (error) {
      setMessage(`❌ Failed to connect to ${gameName}: ${error.response?.data?.error || error.message}`);
    } finally {
      setConnecting(false);
    }
  };

  const disconnectGame = async (integrationId) => {
    try {
      await axios.delete(`/api/integrations/${integrationId}`);
      setIntegrations(prev => prev.filter(i => i._id !== integrationId));
      setMessage('✅ Game disconnected successfully');
    } catch (error) {
      setMessage(`❌ Failed to disconnect: ${error.response?.data?.error || error.message}`);
    }
  };

  const syncGameData = async (integrationId) => {
    try {
      await axios.post(`/api/integrations/${integrationId}/sync`);
      setMessage('🔄 Game data sync initiated');
    } catch (error) {
      setMessage(`❌ Failed to sync: ${error.response?.data?.error || error.message}`);
    }
  };

  const generateApiKey = async () => {
    try {
      const response = await axios.post('/api/integrations/api-keys');
      const newApiKey = response.data.apiKey;
      setApiKeys(prev => [newApiKey, ...prev]);
      setMessage('🔑 New API key generated successfully');
    } catch (error) {
      setMessage(`❌ Failed to generate API key: ${error.response?.data?.error || error.message}`);
    }
  };

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index} style={{ paddingTop: 20 }}>
      {value === index && children}
    </div>
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return 'success';
      case 'connecting': return 'warning';
      case 'disconnected': return 'error';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected': return <CheckCircle />;
      case 'connecting': return <CircularProgress size={16} />;
      case 'disconnected': return <Error />;
      case 'error': return <Warning />;
      default: return <Info />;
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          <IntegrationInstructions sx={{ mr: 1, verticalAlign: 'middle' }} />
          Game Integration APIs
        </Typography>
        
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<Settings />}
            onClick={() => setActiveTab(3)}
          >
            Settings
          </Button>
          
          <Button
            variant="contained"
            startIcon={<Api />}
            onClick={() => setActiveTab(2)}
          >
            API Keys
          </Button>
        </Box>
      </Box>

      {message && (
        <Alert severity={message.includes('❌') ? 'error' : 'success'} sx={{ mb: 2 }}>
          {message}
        </Alert>
      )}

      <Paper sx={{ width: '100%' }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab label="Game Connections" icon={<Gamepad />} />
          <Tab label="Data Sync" icon={<Sync />} />
          <Tab label="API Keys" icon={<Api />} />
          <Tab label="Settings" icon={<Settings />} />
        </Tabs>
      </Paper>

      {/* Tab 1: Game Connections */}
      <TabPanel value={activeTab} index={0}>
        <Grid container spacing={3}>
          {/* Available Games */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Gamepad sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Available Games
                </Typography>
                
                <Grid container spacing={2}>
                  {supportedGames.map((game) => {
                    const isConnected = integrations.some(i => i.game === game);
                    
                    return (
                      <Grid item xs={12} sm={6} key={game}>
                        <Card variant="outlined">
                          <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Avatar sx={{ width: 48, height: 48, mx: 'auto', mb: 1, bgcolor: 'primary.main' }}>
                              <Gamepad />
                            </Avatar>
                            
                            <Typography variant="subtitle1" gutterBottom>
                              {game}
                            </Typography>
                            
                            <Chip 
                              label={isConnected ? 'Connected' : 'Available'}
                              color={isConnected ? 'success' : 'default'}
                              size="small"
                              sx={{ mb: 2 }}
                            />
                            
                            {isConnected ? (
                              <Button
                                variant="outlined"
                                color="error"
                                size="small"
                                onClick={() => {
                                  const integration = integrations.find(i => i.game === game);
                                  if (integration) disconnectGame(integration._id);
                                }}
                              >
                                Disconnect
                              </Button>
                            ) : (
                              <Button
                                variant="contained"
                                size="small"
                                onClick={() => connectGame(game)}
                                disabled={connecting}
                                startIcon={connecting ? <CircularProgress size={16} /> : <PlayArrow />}
                              >
                                {connecting ? 'Connecting...' : 'Connect'}
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
          
          {/* Connection Status */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <CheckCircle sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Connection Status
                </Typography>
                
                {integrations.length > 0 ? (
                  <List dense>
                    {integrations.map((integration) => (
                      <ListItem key={integration._id} sx={{ px: 0 }}>
                        <ListItemIcon>
                          <Badge
                            badgeContent={getStatusIcon(integration.status)}
                            color={getStatusColor(integration.status)}
                          >
                            <Avatar sx={{ width: 24, height: 24, bgcolor: 'primary.main' }}>
                              <Gamepad fontSize="small" />
                            </Avatar>
                          </Badge>
                        </ListItemIcon>
                        <ListItemText
                          primary={integration.game}
                          secondary={`${integration.status} • Last sync: ${new Date(integration.lastSync || Date.now()).toLocaleDateString()}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Box textAlign="center" py={2}>
                    <Typography variant="body2" color="text.secondary">
                      No games connected yet
                    </Typography>
                  </Box>
                )}
                
                <Divider sx={{ my: 2 }} />
                
                <Typography variant="subtitle2" gutterBottom>
                  Quick Actions
                </Typography>
                
                <Box display="flex" gap={1} flexWrap="wrap">
                  <Button size="small" startIcon={<Sync />} variant="outlined">
                    Sync All
                  </Button>
                  <Button size="small" startIcon={<Storage />} variant="outlined">
                    Backup Data
                  </Button>
                  <Button size="small" startIcon={<Refresh />} variant="outlined">
                    Refresh Status
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 2: Data Sync */}
      <TabPanel value={activeTab} index={1}>
        <Grid container spacing={3}>
          {/* Sync Overview */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Sync sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Data Synchronization
                </Typography>
                
                {integrations.length > 0 ? (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Game</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Last Sync</TableCell>
                          <TableCell>Data Size</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {integrations.map((integration) => (
                          <TableRow key={integration._id}>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Avatar sx={{ width: 24, height: 24 }}>
                                  <Gamepad fontSize="small" />
                                </Avatar>
                                <Typography variant="body2">
                                  {integration.game}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Chip 
                                label={integration.status}
                                color={getStatusColor(integration.status)}
                                size="small"
                                icon={getStatusIcon(integration.status)}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {new Date(integration.lastSync || Date.now()).toLocaleString()}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {integration.dataSize || '0 MB'}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Box display="flex" gap={1}>
                                <Tooltip title="Sync Now">
                                  <IconButton 
                                    size="small"
                                    onClick={() => syncGameData(integration._id)}
                                  >
                                    <Sync />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="View Data">
                                  <IconButton size="small">
                                    <DataUsage />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Download">
                                  <IconButton size="small">
                                    <Download />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Sync sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary" gutterBottom>
                      No Integrations Available
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Connect to games first to enable data synchronization
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<Gamepad />}
                      onClick={() => setActiveTab(0)}
                    >
                      Connect Games
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
          
          {/* Sync Statistics */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <TrendingUp sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Sync Statistics
                </Typography>
                
                {integrations.length > 0 ? (
                  <Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Total Data</Typography>
                      <Typography variant="caption">
                        {integrations.reduce((acc, i) => acc + (parseInt(i.dataSize) || 0), 0)} MB
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={Math.min(integrations.reduce((acc, i) => acc + (parseInt(i.dataSize) || 0), 0) / 100, 100)}
                      sx={{ mb: 3 }}
                    />
                    
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Connected Games</Typography>
                      <Typography variant="caption">{integrations.length}</Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={(integrations.length / supportedGames.length) * 100}
                      sx={{ mb: 3 }}
                    />
                    
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Sync Success Rate</Typography>
                      <Typography variant="caption">
                        {Math.round((integrations.filter(i => i.status === 'connected').length / integrations.length) * 100)}%
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={(integrations.filter(i => i.status === 'connected').length / integrations.length) * 100}
                    />
                  </Box>
                ) : (
                  <Box textAlign="center" py={2}>
                    <Typography variant="body2" color="text.secondary">
                      No sync data available
                    </Typography>
                  </Box>
                )}
                
                <Divider sx={{ my: 2 }} />
                
                <Typography variant="subtitle2" gutterBottom>
                  Sync Schedule
                </Typography>
                
                <List dense>
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Auto-sync enabled"
                      secondary="Every hour"
                    />
                  </ListItem>
                  
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Real-time updates"
                      secondary="WebSocket enabled"
                    />
                  </ListItem>
                  
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Data backup"
                      secondary="Daily backups"
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 3: API Keys */}
      <TabPanel value={activeTab} index={2}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">
                    <Api sx={{ mr: 1, verticalAlign: 'middle' }} />
                    API Keys
                  </Typography>
                  
                  <Button
                    variant="contained"
                    startIcon={<Api />}
                    onClick={generateApiKey}
                  >
                    Generate New Key
                  </Button>
                </Box>
                
                {apiKeys.length > 0 ? (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Key Name</TableCell>
                          <TableCell>Permissions</TableCell>
                          <TableCell>Created</TableCell>
                          <TableCell>Last Used</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {apiKeys.map((apiKey) => (
                          <TableRow key={apiKey._id}>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Code color="primary" />
                                <Typography variant="body2">
                                  {apiKey.name || 'Unnamed Key'}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Box display="flex" gap={0.5}>
                                {apiKey.permissions?.map((perm, index) => (
                                  <Chip key={index} label={perm} size="small" variant="outlined" />
                                ))}
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {new Date(apiKey.createdAt).toLocaleDateString()}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {apiKey.lastUsed ? new Date(apiKey.lastUsed).toLocaleDateString() : 'Never'}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip 
                                label={apiKey.active ? 'Active' : 'Inactive'}
                                color={apiKey.active ? 'success' : 'default'}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Box display="flex" gap={1}>
                                <Tooltip title="Copy Key">
                                  <IconButton size="small">
                                    <Upload />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="View Usage">
                                  <IconButton size="small">
                                    <DataUsage />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Revoke">
                                  <IconButton size="small" color="error">
                                    <Stop />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Api sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary" gutterBottom>
                      No API Keys Generated
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Generate your first API key to start integrating with external applications
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<Api />}
                      onClick={generateApiKey}
                    >
                      Generate API Key
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Security sx={{ mr: 1, verticalAlign: 'middle' }} />
                  API Security
                </Typography>
                
                <List dense>
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Rate limiting enabled"
                      secondary="1000 requests/hour"
                    />
                  </ListItem>
                  
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="HTTPS required"
                      secondary="All API calls encrypted"
                    />
                  </ListItem>
                  
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="JWT authentication"
                      secondary="Secure token-based auth"
                    />
                  </ListItem>
                  
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <CheckCircle color="success" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary="IP whitelisting"
                      secondary="Restrict access by IP"
                    />
                  </ListItem>
                </List>
                
                <Divider sx={{ my: 2 }} />
                
                <Typography variant="subtitle2" gutterBottom>
                  API Documentation
                </Typography>
                
                <Box display="flex" gap={1} flexWrap="wrap">
                  <Button size="small" startIcon={<Code />} variant="outlined">
                    OpenAPI Spec
                  </Button>
                  <Button size="small" startIcon={<Webhook />} variant="outlined">
                    Webhooks
                  </Button>
                  <Button size="small" startIcon={<Router />} variant="outlined">
                    Endpoints
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 4: Settings */}
      <TabPanel value={activeTab} index={3}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Settings sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Integration Preferences
                </Typography>
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={integrationConfig.autoSync}
                      onChange={(e) => setIntegrationConfig(prev => ({ ...prev, autoSync: e.target.checked }))}
                    />
                  }
                  label="Auto-sync enabled"
                  sx={{ mb: 2 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={integrationConfig.realTimeUpdates}
                      onChange={(e) => setIntegrationConfig(prev => ({ ...prev, realTimeUpdates: e.target.checked }))}
                    />
                  }
                  label="Real-time updates"
                  sx={{ mb: 2 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={integrationConfig.dataBackup}
                      onChange={(e) => setIntegrationConfig(prev => ({ ...prev, dataBackup: e.target.checked }))}
                    />
                  }
                  label="Data backup"
                  sx={{ mb: 2 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={integrationConfig.includeMetadata}
                      onChange={(e) => setIntegrationConfig(prev => ({ ...prev, includeMetadata: e.target.checked }))}
                    />
                  }
                  label="Include metadata"
                  sx={{ mb: 2 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={integrationConfig.includeAssets}
                      onChange={(e) => setIntegrationConfig(prev => ({ ...prev, includeAssets: e.target.checked }))}
                    />
                  }
                  label="Include assets (images, files)"
                  sx={{ mb: 2 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={integrationConfig.includeMods}
                      onChange={(e) => setIntegrationConfig(prev => ({ ...prev, includeMods: e.target.checked }))}
                    />
                  }
                  label="Include mod data"
                  sx={{ mb: 2 }}
                />
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Cloud sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Advanced Configuration
                </Typography>
                
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>API Rate Limit</InputLabel>
                  <Select
                    value={integrationConfig.apiRateLimit}
                    onChange={(e) => setIntegrationConfig(prev => ({ ...prev, apiRateLimit: e.target.value }))}
                    label="API Rate Limit"
                  >
                    {apiRateLimits.map(limit => (
                      <MenuItem key={limit.value} value={limit.value}>
                        {limit.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Security Level</InputLabel>
                  <Select
                    value={integrationConfig.securityLevel}
                    onChange={(e) => setIntegrationConfig(prev => ({ ...prev, securityLevel: e.target.value }))}
                    label="Security Level"
                  >
                    {securityLevels.map(level => (
                      <MenuItem key={level.value} value={level.value}>
                        {level.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Sync Frequency</InputLabel>
                  <Select
                    value={integrationConfig.syncFrequency}
                    onChange={(e) => setIntegrationConfig(prev => ({ ...prev, syncFrequency: e.target.value }))}
                    label="Sync Frequency"
                  >
                    {syncFrequencies.map(freq => (
                      <MenuItem key={freq.value} value={freq.value}>
                        {freq.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <Button variant="outlined" fullWidth>
                  Save Configuration
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>
    </Container>
  );
};

export default GameIntegration;
