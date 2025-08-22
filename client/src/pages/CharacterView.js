import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  Avatar,
  Divider,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  Rating,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Star as StarIcon,
  Visibility as VisibilityIcon,
  Person as PersonIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';

const CharacterView = () => {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [character, setCharacter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ratingDialog, setRatingDialog] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [ratingComment, setRatingComment] = useState('');

  useEffect(() => {
    if (id) {
      loadCharacter();
    }
  }, [id]);

  const loadCharacter = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/characters/${id}`);
      if (response.ok) {
        const data = await response.json();
        setCharacter(data);
      } else {
        setError('Character not found');
      }
    } catch (err) {
      setError('Failed to load character');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this character? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/characters/${id}`, {
        method: 'DELETE',
        headers: {
          'x-auth-token': user.token
        }
      });

      if (response.ok) {
        navigate('/dashboard');
      } else {
        setError('Failed to delete character');
      }
    } catch (err) {
      setError('Failed to delete character');
    }
  };

  const handleRating = async () => {
    try {
      const response = await fetch(`/api/characters/${id}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': user.token
        },
        body: JSON.stringify({
          rating: userRating,
          comment: ratingComment
        })
      });

      if (response.ok) {
        setRatingDialog(false);
        loadCharacter(); // Refresh to show new rating
      } else {
        setError('Failed to submit rating');
      }
    } catch (err) {
      setError('Failed to submit rating');
    }
  };

  const calculateModifier = (stat) => {
    return Math.floor((stat - 10) / 2);
  };

  const calculatePowerLevel = () => {
    if (!character) return 0;
    const totalStats = Object.values(character.stats).reduce((sum, stat) => sum + stat, 0);
    return Math.floor(totalStats / 6) + (character.level || 1);
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error || !character) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">{error || 'Character not found'}</Alert>
      </Container>
    );
  }

  const isOwner = user && character.owner === user.id;
  const canRate = user && !isOwner && character.isPublic;

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Character Header */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item>
            <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.main' }}>
              {character.name?.charAt(0) || 'C'}
            </Avatar>
          </Grid>
          <Grid item xs>
            <Typography variant="h3" gutterBottom>
              {character.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
              <Chip label={character.game} color="primary" />
              <Chip label={`Level ${character.level || 1}`} variant="outlined" />
              {character.race && <Chip label={character.race} variant="outlined" />}
              {character.class && <Chip label={character.class} variant="outlined" />}
            </Box>
            {character.isPublic && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Rating value={character.rating?.average || 0} readOnly size="small" />
                <Typography variant="body2" color="text.secondary">
                  ({character.rating?.count || 0} ratings)
                </Typography>
              </Box>
            )}
          </Grid>
          <Grid item>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {isOwner && (
                <>
                  <Button
                    variant="outlined"
                    startIcon={<EditIcon />}
                    onClick={() => navigate(`/characters/${id}/edit`)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={handleDelete}
                  >
                    Delete
                  </Button>
                </>
              )}
              {canRate && (
                <Button
                  variant="contained"
                  startIcon={<StarIcon />}
                  onClick={() => setRatingDialog(true)}
                >
                  Rate
                </Button>
              )}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={3}>
        {/* Basic Information */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              Basic Information
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Game System</Typography>
                <Typography variant="body1">{character.game}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Level</Typography>
                <Typography variant="body1">{character.level || 1}</Typography>
              </Grid>
              {character.race && (
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Race</Typography>
                  <Typography variant="body1">{character.race}</Typography>
                </Grid>
              )}
              {character.class && (
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Class</Typography>
                  <Typography variant="body1">{character.class}</Typography>
                </Grid>
              )}
              {character.background && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Background</Typography>
                  <Typography variant="body1">{character.background}</Typography>
                </Grid>
              )}
            </Grid>
          </Paper>
        </Grid>

        {/* Appearance */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              Appearance
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Grid container spacing={2}>
              {character.appearance?.height && (
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Height</Typography>
                  <Typography variant="body1">{character.appearance.height}</Typography>
                </Grid>
              )}
              {character.appearance?.weight && (
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Weight</Typography>
                  <Typography variant="body1">{character.appearance.weight}</Typography>
                </Grid>
              )}
              {character.appearance?.hairColor && (
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Hair Color</Typography>
                  <Typography variant="body1">{character.appearance.hairColor}</Typography>
                </Grid>
              )}
              {character.appearance?.eyeColor && (
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Eye Color</Typography>
                  <Typography variant="body1">{character.appearance.eyeColor}</Typography>
                </Grid>
              )}
              {character.appearance?.distinguishingFeatures && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Distinguishing Features</Typography>
                  <Typography variant="body1">{character.appearance.distinguishingFeatures}</Typography>
                </Grid>
              )}
            </Grid>
          </Paper>
        </Grid>

        {/* Ability Scores */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              Ability Scores
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Grid container spacing={2}>
              {Object.entries(character.stats || {}).map(([stat, value]) => (
                <Grid item xs={12} sm={6} md={4} key={stat}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h6" color="primary" gutterBottom>
                        {stat.charAt(0).toUpperCase() + stat.slice(1)}
                      </Typography>
                      <Typography variant="h4" gutterBottom>
                        {value}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Modifier: {calculateModifier(value) >= 0 ? '+' : ''}{calculateModifier(value)}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        {/* Skills */}
        {character.skills && character.skills.length > 0 && (
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom>
                Skills
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {character.skills.map(skill => (
                  <Chip key={skill} label={skill} color="primary" />
                ))}
              </Box>
            </Paper>
          </Grid>
        )}

        {/* Equipment */}
        {character.equipment && character.equipment.length > 0 && (
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom>
                Equipment
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <List dense>
                {character.equipment.map((item, index) => (
                  <ListItem key={index}>
                    <ListItemText primary={item} />
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>
        )}

        {/* Backstory */}
        {character.backstory && (
          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom>
                Backstory
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                {character.backstory}
              </Typography>
            </Paper>
          </Grid>
        )}

        {/* Build Analysis */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              Build Analysis
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" color="primary">
                      {calculatePowerLevel()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Power Level
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" color="primary">
                      {character.skills?.length || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Skills Known
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" color="primary">
                      {character.equipment?.length || 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Equipment Items
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Rating Dialog */}
      <Dialog open={ratingDialog} onClose={() => setRatingDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Rate Character</DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              How would you rate this character?
            </Typography>
            <Rating
              value={userRating}
              onChange={(event, newValue) => setUserRating(newValue)}
              size="large"
            />
          </Box>
          <TextField
            fullWidth
            label="Comment (optional)"
            value={ratingComment}
            onChange={(e) => setRatingComment(e.target.value)}
            multiline
            rows={3}
            placeholder="Share your thoughts about this character..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRatingDialog(false)}>Cancel</Button>
          <Button onClick={handleRating} variant="contained" disabled={!userRating}>
            Submit Rating
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CharacterView;
