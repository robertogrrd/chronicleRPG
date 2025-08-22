import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Fab,
  CircularProgress,
  Alert,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  OutlinedInput
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  FilterList as FilterIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const Journal = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGame, setFilterGame] = useState('');
  const [filterCharacter, setFilterCharacter] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    game: '',
    character: '',
    tags: []
  });

  useEffect(() => {
    if (user) {
      loadEntries();
    }
  }, [user]);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/journal/entries', {
        headers: {
          'x-auth-token': user.token
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setEntries(data || []);
      } else {
        setError('Failed to load journal entries');
      }
    } catch (err) {
      setError('Failed to load journal entries');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.content.trim() || !formData.game.trim() || !formData.character.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const url = editingEntry ? `/api/journal/entries/${editingEntry.id}` : '/api/journal/entries';
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': user.token
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        if (editingEntry) {
          setEntries(prev => prev.map(entry => entry.id === editingEntry.id ? data : entry));
          setSuccess('Journal entry updated successfully!');
        } else {
          setEntries(prev => [data, ...prev]);
          setSuccess('Journal entry created successfully!');
        }
        handleCloseDialog();
      } else {
        const errorData = await response.json();
        setError(errorData.msg || 'Failed to save entry');
      }
    } catch (err) {
      setError('Failed to save entry');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (entryId) => {
    if (!window.confirm('Are you sure you want to delete this entry?')) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/journal/entries/${entryId}`, {
        method: 'DELETE',
        headers: {
          'x-auth-token': user.token
        }
      });

      if (response.ok) {
        setEntries(prev => prev.filter(entry => entry.id !== entryId));
        setSuccess('Entry deleted successfully!');
      } else {
        setError('Failed to delete entry');
      }
    } catch (err) {
      setError('Failed to delete entry');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      title: entry.title,
      content: entry.content,
      game: entry.game,
      character: entry.character,
      tags: entry.tags || []
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingEntry(null);
    setFormData({
      title: '',
      content: '',
      game: '',
      character: '',
      tags: []
    });
    setError('');
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleTagChange = (event) => {
    const value = event.target.value;
    setFormData(prev => ({
      ...prev,
      tags: typeof value === 'string' ? value.split(',') : value
    }));
  };

  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         entry.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGame = !filterGame || entry.game === filterGame;
    const matchesCharacter = !filterCharacter || entry.character === filterCharacter;
    
    return matchesSearch && matchesGame && matchesCharacter;
  });

  const uniqueGames = [...new Set(entries.map(entry => entry.game))];
  const uniqueCharacters = [...new Set(entries.map(entry => entry.character))];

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
        RPG Journal
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* Search and Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Filter by Game</InputLabel>
              <Select
                value={filterGame}
                onChange={(e) => setFilterGame(e.target.value)}
                label="Filter by Game"
              >
                <MenuItem value="">All Games</MenuItem>
                {uniqueGames.map(game => (
                  <MenuItem key={game} value={game}>{game}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Filter by Character</InputLabel>
              <Select
                value={filterCharacter}
                onChange={(e) => setFilterCharacter(e.target.value)}
                label="Filter by Character"
              >
                <MenuItem value="">All Characters</MenuItem>
                {uniqueCharacters.map(character => (
                  <MenuItem key={character} value={character}>{character}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => {
                setSearchQuery('');
                setFilterGame('');
                setFilterCharacter('');
              }}
            >
              Clear Filters
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Entries Grid */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {filteredEntries.map(entry => (
            <Grid item xs={12} md={6} lg={4} key={entry.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" gutterBottom>
                    {entry.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {entry.content.length > 150 
                      ? `${entry.content.substring(0, 150)}...` 
                      : entry.content
                    }
                  </Typography>
                  
                  <Box sx={{ mb: 2 }}>
                    <Chip label={entry.game} size="small" sx={{ mr: 1, mb: 1 }} />
                    <Chip label={entry.character} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
                  </Box>
                  
                  {entry.tags && entry.tags.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      {entry.tags.map(tag => (
                        <Chip 
                          key={tag} 
                          label={tag} 
                          size="small" 
                          variant="outlined" 
                          sx={{ mr: 0.5, mb: 0.5 }} 
                        />
                      ))}
                    </Box>
                  )}
                  
                  <Typography variant="caption" color="text.secondary">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </Typography>
                </CardContent>
                
                <CardActions>
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => handleEdit(entry)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    startIcon={<DeleteIcon />}
                    onClick={() => handleDelete(entry.id)}
                    color="error"
                  >
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
          
          {filteredEntries.length === 0 && (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {entries.length === 0 ? 'No journal entries yet' : 'No entries match your filters'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {entries.length === 0 
                    ? 'Start documenting your RPG adventures by creating your first entry!'
                    : 'Try adjusting your search or filters to find more entries.'
                  }
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}

      {/* Add Entry FAB */}
      <Fab
        color="primary"
        aria-label="add entry"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setOpenDialog(true)}
      >
        <AddIcon />
      </Fab>

      {/* Add/Edit Entry Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingEntry ? 'Edit Journal Entry' : 'New Journal Entry'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Game"
                value={formData.game}
                onChange={(e) => handleInputChange('game', e.target.value)}
                required
                placeholder="e.g., D&D 5e, Pathfinder, Cyberpunk"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Character"
                value={formData.character}
                onChange={(e) => handleInputChange('character', e.target.value)}
                required
                placeholder="Character name"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Content"
                value={formData.content}
                onChange={(e) => handleInputChange('content', e.target.value)}
                required
                multiline
                rows={6}
                placeholder="Write about your adventure, session notes, or character development..."
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Tags</InputLabel>
                <Select
                  multiple
                  value={formData.tags}
                  onChange={handleTagChange}
                  input={<OutlinedInput label="Tags" />}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {['adventure', 'combat', 'roleplay', 'loot', 'quest', 'session-notes'].map((tag) => (
                    <MenuItem key={tag} value={tag}>
                      {tag}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : (editingEntry ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Journal;
