import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Avatar,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  Tabs,
  Tab,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert,
  Divider
} from '@mui/material';
import {
  Search as SearchIcon,
  PersonAdd as PersonAddIcon,
  PersonRemove as PersonRemoveIcon,
  Visibility as VisibilityIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const Social = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [discoverUsers, setDiscoverUsers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [socialFeed, setSocialFeed] = useState([]);

  useEffect(() => {
    if (user) {
      loadSocialData();
    }
  }, [user]);

  const loadSocialData = async () => {
    setLoading(true);
    try {
      // Load discover users
      const discoverResponse = await fetch('/api/social/discover');
      if (discoverResponse.ok) {
        const data = await discoverResponse.json();
        setDiscoverUsers(data.users || []);
      }

      // Load following
      const followingResponse = await fetch('/api/social/following', {
        headers: {
          'x-auth-token': user.token
        }
      });
      if (followingResponse.ok) {
        const data = await followingResponse.json();
        setFollowing(data || []);
      }

      // Load followers
      const followersResponse = await fetch('/api/social/followers', {
        headers: {
          'x-auth-token': user.token
        }
      });
      if (followersResponse.ok) {
        const data = await followersResponse.json();
        setFollowers(data || []);
      }

      // Load social feed
      const feedResponse = await fetch('/api/social/feed', {
        headers: {
          'x-auth-token': user.token
        }
      });
      if (feedResponse.ok) {
        const data = await feedResponse.json();
        setSocialFeed(data.feed || []);
      }
    } catch (err) {
      setError('Failed to load social data');
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (userId) => {
    try {
      const response = await fetch(`/api/social/follow/${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': user.token
        }
      });

      if (response.ok) {
        // Refresh social data
        loadSocialData();
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to follow user');
      }
    } catch (err) {
      setError('Failed to follow user');
    }
  };

  const handleUnfollow = async (userId) => {
    try {
      const response = await fetch(`/api/social/follow/${userId}`, {
        method: 'DELETE',
        headers: {
          'x-auth-token': user.token
        }
      });

      if (response.ok) {
        // Refresh social data
        loadSocialData();
      } else {
        const data = await response.json();
        setError(data.msg || 'Failed to unfollow user');
      }
    } catch (err) {
      setError('Failed to unfollow user');
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch(`/api/social/discover?search=${encodeURIComponent(searchQuery)}`);
      if (response.ok) {
        const data = await response.json();
        setDiscoverUsers(data.users || []);
      }
    } catch (err) {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const renderUserCard = (userData, showFollowButton = true) => (
    <Card key={userData._id || userData.id} sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar src={userData.avatar} sx={{ mr: 2, width: 56, height: 56 }} />
          <Box>
            <Typography variant="h6" gutterBottom>
              {userData.username}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {userData.bio || 'No bio available'}
            </Typography>
          </Box>
        </Box>
        
        <Box sx={{ mb: 2 }}>
          <Chip 
            label={`${userData.stats?.totalCharacters || 0} Characters`} 
            size="small" 
            sx={{ mr: 1 }} 
          />
          {userData.characters && userData.characters.length > 0 && (
            <Chip 
              label={userData.characters[0]?.game || 'Unknown Game'} 
              size="small" 
              variant="outlined" 
            />
          )}
        </Box>

        {showFollowButton && (
          <CardActions>
            {following.some(u => u._id === userData._id || u.id === userData.id) ? (
              <Button
                size="small"
                startIcon={<PersonRemoveIcon />}
                onClick={() => handleUnfollow(userData._id || userData.id)}
                variant="outlined"
                color="error"
              >
                Unfollow
              </Button>
            ) : (
              <Button
                size="small"
                startIcon={<PersonAddIcon />}
                onClick={() => handleFollow(userData._id || userData.id)}
                variant="contained"
              >
                Follow
              </Button>
            )}
            <Button
              size="small"
              startIcon={<VisibilityIcon />}
              variant="text"
            >
              View Profile
            </Button>
          </CardActions>
        )}
      </CardContent>
    </Card>
  );

  const renderFeedItem = (item) => (
    <Card key={item.timestamp} sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar src={item.user.avatar} sx={{ mr: 2, width: 40, height: 40 }} />
          <Box>
            <Typography variant="subtitle1">
              {item.user.username}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {new Date(item.timestamp).toLocaleDateString()}
            </Typography>
          </Box>
        </Box>
        
        <Typography variant="body1" gutterBottom>
          Updated their character <strong>{item.character.name}</strong> in {item.character.game}
        </Typography>
        
        <Box sx={{ mt: 2 }}>
          <Chip label={`Level ${item.character.level}`} size="small" sx={{ mr: 1 }} />
          <Chip label={item.character.game} size="small" variant="outlined" />
        </Box>
      </CardContent>
    </Card>
  );

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Social Hub
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab label="Discover" />
          <Tab label="Following" />
          <Tab label="Followers" />
          <Tab label="Feed" />
        </Tabs>
      </Paper>

      {/* Search Bar */}
      {activeTab === 0 && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              fullWidth
              placeholder="Search for users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="contained"
              onClick={handleSearch}
              disabled={loading || !searchQuery.trim()}
            >
              Search
            </Button>
          </Box>
        </Paper>
      )}

      {/* Content based on active tab */}
      {activeTab === 0 && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Discover Players
          </Typography>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={3}>
              {discoverUsers.map(userData => (
                <Grid item xs={12} sm={6} md={4} key={userData._id || userData.id}>
                  {renderUserCard(userData, true)}
                </Grid>
              ))}
              {discoverUsers.length === 0 && (
                <Grid item xs={12}>
                  <Typography variant="body1" color="text.secondary" textAlign="center">
                    No users found. Try adjusting your search.
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </Box>
      )}

      {activeTab === 1 && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Following ({following.length})
          </Typography>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={3}>
              {following.map(userData => (
                <Grid item xs={12} sm={6} md={4} key={userData._id || userData.id}>
                  {renderUserCard(userData, false)}
                </Grid>
              ))}
              {following.length === 0 && (
                <Grid item xs={12}>
                  <Typography variant="body1" color="text.secondary" textAlign="center">
                    You're not following anyone yet. Discover new players in the Discover tab!
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </Box>
      )}

      {activeTab === 2 && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Followers ({followers.length})
          </Typography>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={3}>
              {followers.map(userData => (
                <Grid item xs={12} sm={6} md={4} key={userData._id || userData.id}>
                  {renderUserCard(userData, false)}
                </Grid>
              ))}
              {followers.length === 0 && (
                <Grid item xs={12}>
                  <Typography variant="body1" color="text.secondary" textAlign="center">
                    No followers yet. Start sharing your characters to get noticed!
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </Box>
      )}

      {activeTab === 3 && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Activity Feed
          </Typography>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box>
              {socialFeed.map(renderFeedItem)}
              {socialFeed.length === 0 && (
                <Typography variant="body1" color="text.secondary" textAlign="center">
                  No activity yet. Follow some players to see their updates!
                </Typography>
              )}
            </Box>
          )}
        </Box>
      )}
    </Container>
  );
};

export default Social;
