import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  OutlinedInput,
  Alert,
  CircularProgress,
  Divider,
  Card,
  CardContent
} from '@mui/material';
import { Save as SaveIcon, Cancel as CancelIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const CharacterCreator = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    game: '',
    level: 1,
    race: '',
    class: '',
    background: '',
    appearance: {
      height: '',
      weight: '',
      hairColor: '',
      eyeColor: '',
      distinguishingFeatures: ''
    },
    stats: {
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10
    },
    skills: [],
    equipment: [],
    backstory: '',
    isPublic: false
  });

  const gameSystems = [
    'D&D 5e',
    'Pathfinder 2e',
    'Cyberpunk 2077',
    'Star Wars RPG',
    'Call of Cthulhu',
    'Vampire: The Masquerade',
    'Shadowrun',
    'Other'
  ];

  const races = [
    'Human', 'Elf', 'Dwarf', 'Halfling', 'Half-Orc', 'Tiefling',
    'Dragonborn', 'Gnome', 'Half-Elf', 'Aarakocra', 'Genasi', 'Other'
  ];

  const classes = [
    'Fighter', 'Wizard', 'Cleric', 'Rogue', 'Ranger', 'Paladin',
    'Barbarian', 'Bard', 'Druid', 'Monk', 'Sorcerer', 'Warlock', 'Other'
  ];

  const backgrounds = [
    'Acolyte', 'Criminal', 'Folk Hero', 'Noble', 'Sage', 'Soldier',
    'Urchin', 'Entertainer', 'Guild Artisan', 'Hermit', 'Outlander', 'Other'
  ];

  const skills = [
    'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception',
    'History', 'Insight', 'Intimidation', 'Investigation', 'Medicine',
    'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion',
    'Sleight of Hand', 'Stealth', 'Survival'
  ];

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleStatChange = (stat, value) => {
    const numValue = parseInt(value) || 0;
    setFormData(prev => ({
      ...prev,
      stats: {
        ...prev.stats,
        [stat]: Math.max(1, Math.min(20, numValue))
      }
    }));
  };

  const handleSkillToggle = (skill) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter(s => s !== skill)
        : [...prev.skills, skill]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.game.trim()) {
      setError('Name and Game are required fields');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/characters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': user.token
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess('Character created successfully!');
        setTimeout(() => {
          navigate(`/characters/${data._id || data.id}`);
        }, 1500);
      } else {
        const errorData = await response.json();
        setError(errorData.msg || 'Failed to create character');
      }
    } catch (err) {
      setError('Failed to create character');
    } finally {
      setLoading(false);
    }
  };

  const calculateModifier = (stat) => {
    return Math.floor((stat - 10) / 2);
  };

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
        Create New Character
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12}>
            <Typography variant="h5" gutterBottom>
              Basic Information
            </Typography>
            <Divider sx={{ mb: 2 }} />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Character Name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              required
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required>
              <InputLabel>Game System</InputLabel>
              <Select
                value={formData.game}
                onChange={(e) => handleInputChange('game', e.target.value)}
                label="Game System"
              >
                {gameSystems.map(game => (
                  <MenuItem key={game} value={game}>{game}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              label="Level"
              type="number"
              value={formData.level}
              onChange={(e) => handleInputChange('level', parseInt(e.target.value) || 1)}
              inputProps={{ min: 1, max: 20 }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <FormControl fullWidth>
              <InputLabel>Race</InputLabel>
              <Select
                value={formData.race}
                onChange={(e) => handleInputChange('race', e.target.value)}
                label="Race"
              >
                {races.map(race => (
                  <MenuItem key={race} value={race}>{race}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4}>
            <FormControl fullWidth>
              <InputLabel>Class</InputLabel>
              <Select
                value={formData.class}
                onChange={(e) => handleInputChange('class', e.target.value)}
                label="Class"
              >
                {classes.map(cls => (
                  <MenuItem key={cls} value={cls}>{cls}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12}>
            <FormControl fullWidth>
              <InputLabel>Background</InputLabel>
              <Select
                value={formData.background}
                onChange={(e) => handleInputChange('background', e.target.value)}
                label="Background"
              >
                {backgrounds.map(bg => (
                  <MenuItem key={bg} value={bg}>{bg}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Appearance */}
          <Grid item xs={12}>
            <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
              Appearance
            </Typography>
            <Divider sx={{ mb: 2 }} />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Height"
              value={formData.appearance.height}
              onChange={(e) => handleInputChange('appearance.height', e.target.value)}
              placeholder="e.g., 5'8&quot;"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Weight"
              value={formData.appearance.weight}
              onChange={(e) => handleInputChange('appearance.weight', e.target.value)}
              placeholder="e.g., 150 lbs"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Hair Color"
              value={formData.appearance.hairColor}
              onChange={(e) => handleInputChange('appearance.hairColor', e.target.value)}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Eye Color"
              value={formData.appearance.eyeColor}
              onChange={(e) => handleInputChange('appearance.eyeColor', e.target.value)}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Distinguishing Features"
              value={formData.appearance.distinguishingFeatures}
              onChange={(e) => handleInputChange('appearance.distinguishingFeatures', e.target.value)}
              multiline
              rows={2}
              placeholder="Scars, tattoos, unique features..."
            />
          </Grid>

          {/* Stats */}
          <Grid item xs={12}>
            <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
              Ability Scores
            </Typography>
            <Divider sx={{ mb: 2 }} />
          </Grid>

          {Object.entries(formData.stats).map(([stat, value]) => (
            <Grid item xs={12} sm={6} md={4} key={stat}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" color="primary" gutterBottom>
                    {stat.charAt(0).toUpperCase() + stat.slice(1)}
                  </Typography>
                  <TextField
                    fullWidth
                    type="number"
                    value={value}
                    onChange={(e) => handleStatChange(stat, e.target.value)}
                    inputProps={{ min: 1, max: 20 }}
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    Modifier: {calculateModifier(value) >= 0 ? '+' : ''}{calculateModifier(value)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}

          {/* Skills */}
          <Grid item xs={12}>
            <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
              Skills
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Select the skills your character is proficient in:
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {skills.map(skill => (
                <Chip
                  key={skill}
                  label={skill}
                  onClick={() => handleSkillToggle(skill)}
                  color={formData.skills.includes(skill) ? 'primary' : 'default'}
                  variant={formData.skills.includes(skill) ? 'filled' : 'outlined'}
                  clickable
                />
              ))}
            </Box>
          </Grid>

          {/* Backstory */}
          <Grid item xs={12}>
            <Typography variant="h5" gutterBottom sx={{ mt: 3 }}>
              Backstory
            </Typography>
            <Divider sx={{ mb: 2 }} />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Character Backstory"
              value={formData.backstory}
              onChange={(e) => handleInputChange('backstory', e.target.value)}
              multiline
              rows={4}
              placeholder="Tell the story of your character's past, motivations, and goals..."
            />
          </Grid>

          {/* Actions */}
          <Grid item xs={12} sx={{ mt: 3 }}>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                startIcon={<CancelIcon />}
                onClick={() => navigate('/dashboard')}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Create Character'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default CharacterCreator;
