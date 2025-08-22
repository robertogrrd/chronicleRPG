import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  CardActions,
  Button,
  Avatar,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  LinearProgress
} from '@mui/material';
import {
  Person,
  Book,
  Group,
  TrendingUp,
  Add,
  Visibility,
  Edit,
  Star,
  CalendarToday,
  EmojiEvents,
  Psychology,
  School,
  Favorite,
  Timeline
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const Dashboard = () => {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboardData, setDashboardData] = useState({
    characters: [],
    journalEntries: [],
    socialStats: {},
    recentActivity: [],
    rpgInsights: {}
  });

  // Debug logging
  console.log('Dashboard render:', { 
    user, 
    authLoading, 
    isAuthenticated, 
    hasToken: !!user?.token,
    authContext: useAuth()
  });

  useEffect(() => {
    console.log('Dashboard useEffect triggered:', { 
      isAuthenticated, 
      hasUser: !!user, 
      hasToken: !!user?.token,
      authLoading 
    });

    // If we're still loading auth, wait
    if (authLoading) {
      console.log('Still loading auth...');
      return;
    }

    // If we're not authenticated, redirect to login
    if (!isAuthenticated) {
      console.log('User not authenticated, redirecting to login...');
      navigate('/login');
      return;
    }

    // If we have user and token, fetch data
    if (user && user.token) {
      console.log('Fetching dashboard data...');
      fetchDashboardData();
    } else {
      console.log('No user or token available');
    }
  }, [user, isAuthenticated, authLoading, navigate]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch characters
      let characters = [];
      try {
        const charactersResponse = await fetch('/api/characters', {
          headers: { 'x-auth-token': user.token }
        });
        if (charactersResponse.ok) {
          characters = await charactersResponse.json();
        }
      } catch (err) {
        console.log('Characters fetch failed:', err);
      }

      // Fetch journal entries
      let journalEntries = [];
      try {
        const journalResponse = await fetch('/api/journal/entries', {
          headers: { 'x-auth-token': user.token }
        });
        if (journalResponse.ok) {
          journalEntries = await journalResponse.json();
        }
      } catch (err) {
        console.log('Journal fetch failed:', err);
      }

      // Fetch social stats
      let socialStats = { followers: 0, following: 0, reputation: 0 };
      try {
        const socialResponse = await fetch('/api/social/stats', {
          headers: { 'x-auth-token': user.token }
        });
        if (socialResponse.ok) {
          socialStats = await socialResponse.json();
        }
      } catch (err) {
        console.log('Social stats fetch failed:', err);
      }

      setDashboardData({
        characters,
        journalEntries,
        socialStats,
        recentActivity: generateRecentActivity(characters, journalEntries),
        rpgInsights: generateRPGInsights(characters, journalEntries)
      });
    } catch (err) {
      console.error('Dashboard data fetch error:', err);
      setError('Failed to load some dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const generateRecentActivity = (characters, entries) => {
    if (!Array.isArray(characters)) characters = [];
    if (!Array.isArray(entries)) entries = [];
    
    const activities = [];
    
    // Add character activities
    characters.forEach(char => {
      if (char?.name) {
        activities.push({
          type: 'character',
          title: `Updated ${char.name}`,
          description: `Level ${char.level || 1} ${char.race || 'Unknown'} ${char.class || 'Unknown'}`,
          timestamp: char.updatedAt || new Date(),
          icon: <Person color="primary" />
        });
      }
    });

    // Add journal activities
    entries.slice(0, 3).forEach(entry => {
      if (entry?.title && entry?.content) {
        activities.push({
          type: 'journal',
          title: entry.title,
          description: entry.content.substring(0, 50) + '...',
          timestamp: entry.createdAt || new Date(),
          icon: <Book color="secondary" />
        });
      }
    });

    return activities
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5);
  };

  const generateRPGInsights = (characters, entries) => {
    if (!Array.isArray(characters)) characters = [];
    if (!Array.isArray(entries)) entries = [];
    
    const totalCharacters = characters.length;
    const totalLevels = characters.reduce((sum, char) => {
      const level = char?.level || 1;
      return sum + Math.max(1, Math.min(20, level));
    }, 0);
    const avgLevel = totalCharacters > 0 ? Math.round(totalLevels / totalCharacters) : 0;
    
    const favoriteGenres = characters.reduce((acc, char) => {
      if (char?.game) {
        acc[char.game] = (acc[char.game] || 0) + 1;
      }
      return acc;
    }, {});

    const mostPlayedGame = Object.entries(favoriteGenres)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'None';

    return {
      totalCharacters,
      avgLevel,
      mostPlayedGame,
      totalJournalEntries: entries.length,
      completionRate: calculateCompletionRate(characters)
    };
  };

  const calculateCompletionRate = (characters) => {
    if (characters.length === 0) return 0;
    const completed = characters.filter(char => char.level >= 20).length;
    return Math.round((completed / characters.length) * 100);
  };

  const getCharacterProgress = (character) => {
    if (!character || !character.level) return 0;
    const maxLevel = 20;
    const level = Math.max(1, Math.min(20, character.level));
    return (level / maxLevel) * 100;
  };

  // Show loading while auth is being determined
  if (authLoading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>Checking authentication...</Typography>
        <Button 
          variant="outlined" 
          onClick={() => console.log('Current auth state:', { user, authLoading, isAuthenticated })}
          sx={{ mt: 2 }}
        >
          Debug Auth State
        </Button>
        <Box sx={{ mt: 2, textAlign: 'left', maxWidth: 400, mx: 'auto' }}>
          <Typography variant="body2" color="text.secondary">
            <strong>Debug Info:</strong><br/>
            User: {user ? 'Yes' : 'No'}<br/>
            Token: {user?.token ? 'Yes' : 'No'}<br/>
            Auth Loading: {authLoading ? 'Yes' : 'No'}<br/>
            Is Authenticated: {isAuthenticated ? 'Yes' : 'No'}
          </Typography>
        </Box>
      </Container>
    );
  }

  // Show loading while auth is being determined
  if (!isAuthenticated) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>Redirecting to login...</Typography>
      </Container>
    );
  }

  // Show loading while dashboard data is being fetched
  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading your RPG journey...</Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Paper elevation={3} sx={{ p: 4, mb: 4, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
          <Box textAlign="center" color="white">
            <Typography variant="h3" component="h1" gutterBottom>
              Welcome back, {user?.username}!
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.9 }}>
              Ready to continue your epic RPG adventure?
            </Typography>
            <Box sx={{ mt: 3 }}>
              <Chip 
                icon={<EmojiEvents />} 
                label={`${dashboardData.rpgInsights.totalCharacters} Characters`} 
                sx={{ mr: 2, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} 
              />
              <Chip 
                icon={<Book />} 
                label={`${dashboardData.rpgInsights.totalJournalEntries} Journal Entries`} 
                sx={{ mr: 2, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} 
              />
              <Chip 
                icon={<TrendingUp />} 
                label={`Level ${dashboardData.rpgInsights.avgLevel} Average`} 
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} 
              />
            </Box>
          </Box>
        </Paper>
      </motion.div>

      <Grid container spacing={3}>
        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <Grid item xs={12} md={4}>
            <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
              <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <Add sx={{ mr: 1, color: 'primary.main' }} />
                Quick Actions
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<Person />}
                  onClick={() => navigate('/characters/create')}
                  fullWidth
                  size="large"
                >
                  Create Character
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Book />}
                  onClick={() => navigate('/journal')}
                  fullWidth
                  size="large"
                >
                  Write Journal Entry
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Group />}
                  onClick={() => navigate('/social')}
                  fullWidth
                  size="large"
                >
                  Discover Players
                </Button>
              </Box>
            </Paper>
          </Grid>
        </motion.div>

        {/* RPG Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Grid item xs={12} md={8}>
            <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
              <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <Psychology sx={{ mr: 1, color: 'secondary.main' }} />
                RPG Insights
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="primary" gutterBottom>
                      {dashboardData.rpgInsights.totalCharacters}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Characters
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="secondary" gutterBottom>
                      {dashboardData.rpgInsights.avgLevel}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Average Level
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="success.main" gutterBottom>
                      {dashboardData.rpgInsights.completionRate}%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Completion Rate
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="info.main" gutterBottom>
                      {dashboardData.rpgInsights.mostPlayedGame}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Favorite Game
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Grid>
        </motion.div>

        {/* Character Overview */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <Grid item xs={12}>
            <Paper elevation={2} sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center' }}>
                  <Person sx={{ mr: 1, color: 'primary.main' }} />
                  Your Characters
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<Visibility />}
                  onClick={() => navigate('/characters')}
                >
                  View All
                </Button>
              </Box>
              
              {dashboardData.characters.length === 0 ? (
                <Box textAlign="center" sx={{ py: 4 }}>
                  <Person sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No characters yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Start your RPG journey by creating your first character!
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/characters/create')}
                  >
                    Create Character
                  </Button>
                </Box>
              ) : (
                <Grid container spacing={2}>
                  {dashboardData.characters.slice(0, 6).map((character) => (
                    <Grid item xs={12} sm={6} md={4} key={character._id || character.id}>
                      <Card elevation={1} sx={{ height: '100%' }}>
                        <CardContent>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                            <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                              {character.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography variant="h6" noWrap>
                                {character.name}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                Level {character.level} {character.race}
                              </Typography>
                            </Box>
                          </Box>
                          
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {character.class} • {character.game}
                          </Typography>
                          
                          <Box sx={{ mb: 2 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                              <Typography variant="caption">Progress</Typography>
                              <Typography variant="caption">Level {character.level}/20</Typography>
                            </Box>
                            <LinearProgress 
                              variant="determinate" 
                              value={getCharacterProgress(character)} 
                              sx={{ height: 8, borderRadius: 4 }}
                            />
                          </Box>
                        </CardContent>
                        <CardActions>
                          <Button size="small" onClick={() => navigate(`/characters/${character._id || character.id}`)}>
                            View
                          </Button>
                          <Button size="small" onClick={() => navigate(`/characters/${character._id || character.id}/edit`)}>
                            Edit
                          </Button>
                        </CardActions>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Paper>
          </Grid>
        </motion.div>

        {/* Recent Activity & Social Feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <Grid item xs={12} md={6}>
            <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
              <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <Timeline sx={{ mr: 1, color: 'primary.main' }} />
                Recent Activity
              </Typography>
              {dashboardData.recentActivity.length === 0 ? (
                <Box textAlign="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No recent activity
                  </Typography>
                </Box>
              ) : (
                <List>
                  {dashboardData.recentActivity.map((activity, index) => (
                    <React.Fragment key={index}>
                      <ListItem alignItems="flex-start">
                        <ListItemAvatar>
                          {activity.icon}
                        </ListItemAvatar>
                        <ListItemText
                          primary={activity.title}
                          secondary={
                            <React.Fragment>
                              <Typography component="span" variant="body2" color="text.primary">
                                {activity.description}
                              </Typography>
                              <Typography variant="caption" display="block" color="text.secondary">
                                {new Date(activity.timestamp).toLocaleDateString()}
                              </Typography>
                            </React.Fragment>
                          }
                        />
                      </ListItem>
                      {index < dashboardData.recentActivity.length - 1 && <Divider variant="inset" component="li" />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </Paper>
          </Grid>
        </motion.div>

        {/* Social Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          <Grid item xs={12} md={6}>
            <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
              <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <Group sx={{ mr: 1, color: 'secondary.main' }} />
                Social Stats
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Favorite sx={{ color: 'error.main', mr: 1 }} />
                    <Typography variant="body1">Followers</Typography>
                  </Box>
                  <Typography variant="h4" color="error.main">
                    {dashboardData.socialStats.followers || 0}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Person sx={{ color: 'primary.main', mr: 1 }} />
                    <Typography variant="body1">Following</Typography>
                  </Box>
                  <Typography variant="h4" color="primary.main">
                    {dashboardData.socialStats.following || 0}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Star sx={{ color: 'warning.main', mr: 1 }} />
                    <Typography variant="body1">Reputation</Typography>
                  </Box>
                  <Typography variant="h4" color="warning.main">
                    {dashboardData.socialStats.reputation || 0}
                  </Typography>
                </Box>
                
                <Button
                  variant="outlined"
                  startIcon={<Group />}
                  onClick={() => navigate('/social')}
                  fullWidth
                >
                  View Social Feed
                </Button>
              </Box>
            </Paper>
          </Grid>
        </motion.div>
      </Grid>
    </Container>
  );
};

export default Dashboard;
