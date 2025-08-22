import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Rating,
  Avatar,
  CircularProgress,
  Alert,
  Pagination,
  InputAdornment
} from '@mui/material';
import {
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  Star as StarIcon,
  FilterList as FilterIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const CharacterGallery = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGame, setFilterGame] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCharacters, setTotalCharacters] = useState(0);

  useEffect(() => {
    loadCharacters();
  }, [currentPage, searchQuery, filterGame, filterLevel, sortBy]);

  const loadCharacters = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: 12,
        search: searchQuery,
        game: filterGame,
        level: filterLevel,
        sort: sortBy
      });

      const response = await fetch(`/api/characters/public?${params}`);
      if (response.ok) {
        const data = await response.json();
        setCharacters(data.characters || []);
        setTotalPages(data.totalPages || 1);
        setTotalCharacters(data.total || 0);
      } else {
        setError('Failed to load characters');
      }
    } catch (err) {
      setError('Failed to load characters');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadCharacters();
  };

  const handleFilterChange = () => {
    setCurrentPage(1);
    loadCharacters();
  };

  const handlePageChange = (event, value) => {
    setCurrentPage(value);
  };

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

  const levelRanges = [
    '1-5',
    '6-10',
    '11-15',
    '16-20'
  ];

  const sortOptions = [
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
    { value: 'rating', label: 'Highest Rated' },
    { value: 'level', label: 'Highest Level' },
    { value: 'name', label: 'Name A-Z' }
  ];

  const renderCharacterCard = (character) => (
    <Card key={character._id || character.id} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
            {character.name?.charAt(0) || 'C'}
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6" gutterBottom noWrap>
              {character.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              by {character.owner?.username || 'Unknown'}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Chip label={character.game} size="small" color="primary" sx={{ mr: 1, mb: 1 }} />
          <Chip label={`Level ${character.level || 1}`} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
          {character.race && <Chip label={character.race} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />}
          {character.class && <Chip label={character.class} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />}
        </Box>

        {character.rating && (
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Rating value={character.rating.average || 0} readOnly size="small" />
            <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
              ({character.rating.count || 0})
            </Typography>
          </Box>
        )}

        {character.backstory && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {character.backstory.length > 100 
              ? `${character.backstory.substring(0, 100)}...` 
              : character.backstory
            }
          </Typography>
        )}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
          {character.skills && character.skills.slice(0, 3).map(skill => (
            <Chip key={skill} label={skill} size="small" variant="outlined" />
          ))}
          {character.skills && character.skills.length > 3 && (
            <Chip label={`+${character.skills.length - 3} more`} size="small" variant="outlined" />
          )}
        </Box>

        <Typography variant="caption" color="text.secondary">
          Created {new Date(character.createdAt).toLocaleDateString()}
        </Typography>
      </CardContent>

      <CardActions>
        <Button
          size="small"
          startIcon={<VisibilityIcon />}
          onClick={() => navigate(`/characters/${character._id || character.id}`)}
          fullWidth
        >
          View Details
        </Button>
      </CardActions>
    </Card>
  );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Character Gallery
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Discover amazing characters created by the RPG community
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Search and Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <form onSubmit={handleSearch}>
              <TextField
                fullWidth
                placeholder="Search characters..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
            </form>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Game System</InputLabel>
              <Select
                value={filterGame}
                onChange={(e) => {
                  setFilterGame(e.target.value);
                  handleFilterChange();
                }}
                label="Game System"
              >
                <MenuItem value="">All Games</MenuItem>
                {gameSystems.map(game => (
                  <MenuItem key={game} value={game}>{game}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Level Range</InputLabel>
              <Select
                value={filterLevel}
                onChange={(e) => {
                  setFilterLevel(e.target.value);
                  handleFilterChange();
                }}
                label="Level Range"
              >
                <MenuItem value="">All Levels</MenuItem>
                {levelRanges.map(level => (
                  <MenuItem key={level} value={level}>{level}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  handleFilterChange();
                }}
                label="Sort By"
              >
                {sortOptions.map(option => (
                  <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => {
                setSearchQuery('');
                setFilterGame('');
                setFilterLevel('');
                setSortBy('newest');
                setCurrentPage(1);
              }}
            >
              Clear Filters
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Results Summary */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
          {loading ? 'Loading...' : `${totalCharacters} characters found`}
        </Typography>
        {totalPages > 1 && (
          <Pagination
            count={totalPages}
            page={currentPage}
            onChange={handlePageChange}
            color="primary"
          />
        )}
      </Box>

      {/* Characters Grid */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3}>
            {characters.map(renderCharacterCard)}
          </Grid>

          {characters.length === 0 && (
            <Paper sx={{ p: 4, textAlign: 'center', mt: 3 }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No characters found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try adjusting your search criteria or filters to find more characters.
              </Typography>
            </Paper>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={totalPages}
                page={currentPage}
                onChange={handlePageChange}
                color="primary"
                size="large"
              />
            </Box>
          )}
        </>
      )}

      {/* Call to Action */}
      {user && characters.length > 0 && (
        <Paper sx={{ p: 3, mt: 4, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            Want to share your own character?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Create and share your RPG characters with the community
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/characters/create')}
          >
            Create Character
          </Button>
        </Paper>
      )}
    </Container>
  );
};

export default CharacterGallery;
