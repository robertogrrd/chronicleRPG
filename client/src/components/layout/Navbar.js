import React, { useState } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
  Menu,
  MenuItem,
  IconButton,
  useTheme,
  useMediaQuery,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Person,
  Group,
  Book,
  AutoAwesome,
  Settings,
  Close,
  Psychology,
  Home,
  Extension,
  Analytics,
  IntegrationInstructions,
  Star
} from '@mui/icons-material';

import { motion, AnimatePresence } from 'framer-motion';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Organized navigation categories
  const navCategories = [
    {
      title: 'Core',
      items: [
        { text: 'Dashboard', path: '/dashboard', icon: <Dashboard />, badge: null }
      ]
    },
    {
      title: 'Characters',
      items: [
        { text: 'Create Character', path: '/character/create', icon: <Person />, badge: null },
        { text: 'Character Gallery', path: '/gallery', icon: <AutoAwesome />, badge: null },

      ]
    },

    {
      title: 'Management',
      items: [
        { text: 'Mod Manager', path: '/mods', icon: <Extension />, badge: null },
        { text: 'Game Integration', path: '/game-integration', icon: <IntegrationInstructions />, badge: null }
      ]
    },
    {
      title: 'Social',
      items: [
        { text: 'Social Hub', path: '/social', icon: <Group />, badge: null },

        { text: 'Journal', path: '/journal', icon: <Book />, badge: null }
      ]
    }
  ];

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleProfileMenuClose();
    navigate('/');
  };

  const handleMobileToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMobileClose = () => {
    setMobileOpen(false);
  };

  const isActiveRoute = (path) => {
    return location.pathname === path;
  };

  const renderNavItems = () => {
    return navCategories.map((category, categoryIndex) => (
      <Box key={category.title} sx={{ display: 'flex', alignItems: 'center', mx: 1 }}>
        {category.items.map((item, itemIndex) => (
          <Tooltip key={item.text} title={item.text} arrow>
            <Button
              component={RouterLink}
              to={item.path}
              variant={isActiveRoute(item.path) ? 'contained' : 'text'}
              startIcon={item.icon}
              sx={{
                color: isActiveRoute(item.path) ? 'white' : 'text.primary',
                mx: 0.5,
                px: 2,
                py: 1,
                borderRadius: 2,
                position: 'relative',
                '&:hover': {
                  backgroundColor: isActiveRoute(item.path) 
                    ? 'primary.dark' 
                    : 'rgba(124, 58, 237, 0.1)',
                  transform: 'translateY(-2px)',
                  transition: 'all 0.2s ease-in-out'
                },
                transition: 'all 0.2s ease-in-out'
              }}
            >
              {item.text}
              {item.badge && (
                <Chip
                  label={item.badge}
                  size="small"
                  sx={{
                    ml: 1,
                    height: 20,
                    fontSize: '0.7rem',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
                    color: 'white'
                  }}
                />
              )}
            </Button>
          </Tooltip>
        ))}
        {categoryIndex < navCategories.length - 1 && (
          <Divider orientation="vertical" flexItem sx={{ mx: 1, height: 24 }} />
        )}
      </Box>
    ));
  };

  const renderMobileNavItems = () => {
    return navCategories.map((category) => (
      <Box key={category.title}>
        <ListItem sx={{ py: 1 }}>
          <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 600 }}>
            {category.title}
          </Typography>
        </ListItem>
        {category.items.map((item) => (
          <ListItem
            key={item.text}
            component={RouterLink}
            to={item.path}
            onClick={handleMobileClose}
            sx={{
              color: 'text.primary',
              pl: 4,
              py: 1,
              '&:hover': {
                backgroundColor: 'rgba(124, 58, 237, 0.1)'
              }
            }}
          >
            <ListItemIcon sx={{ color: 'primary.main', minWidth: 40 }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText 
              primary={item.text} 
              primaryTypographyProps={{ fontSize: '0.9rem' }}
            />
            {item.badge && (
              <Chip
                label={item.badge}
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.7rem',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
                  color: 'white'
                }}
              />
            )}
          </ListItem>
        ))}
        <Divider sx={{ my: 1 }} />
      </Box>
    ));
  };

  const renderAuthButtons = () => {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Button
          component={RouterLink}
          to="/character/create"
          variant="contained"
          startIcon={<Person />}
          sx={{
            mr: 2,
            background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
            '&:hover': {
              background: 'linear-gradient(135deg, #581c87 0%, #7c3aed 100%)',
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 25px rgba(124, 58, 237, 0.3)'
            },
            transition: 'all 0.2s ease-in-out'
          }}
        >
          Create Character
        </Button>
        <Tooltip title="User Profile" arrow>
          <IconButton
            onClick={handleProfileMenuOpen}
            sx={{ 
              p: 0,
              '&:hover': {
                transform: 'scale(1.1)',
                transition: 'transform 0.2s ease-in-out'
              }
            }}
          >
            <Avatar
              sx={{
                width: 40,
                height: 40,
                background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                border: '2px solid rgba(124, 58, 237, 0.3)'
              }}
            >
              U
            </Avatar>
          </IconButton>
        </Tooltip>
      </Box>
    );
  };

  return (
    <>
      <AppBar
        position="sticky"
        sx={{
          background: 'rgba(26, 26, 46, 0.95)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(124, 58, 237, 0.2)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
        }}
        elevation={0}
      >
        <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, md: 3 } }}>
          {/* Logo and Brand */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Typography
                variant="h5"
                component={RouterLink}
                to="/"
                sx={{
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  textDecoration: 'none',
                  mr: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}
              >
                <Star sx={{ fontSize: '1.2em' }} />
                Chronicle
              </Typography>
            </motion.div>

            {/* Desktop Navigation */}
            {!isMobile && (
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                {renderNavItems()}
              </Box>
            )}
          </Box>

          {/* Right side - Auth buttons and mobile menu */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {!isMobile && renderAuthButtons()}
            
            {/* Mobile menu button */}
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleMobileToggle}
              sx={{ 
                ml: 1,
                display: { md: 'none' },
                '&:hover': {
                  backgroundColor: 'rgba(124, 58, 237, 0.1)'
                }
              }}
            >
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Navigation Drawer */}
      <Drawer
        variant="temporary"
        anchor="right"
        open={mobileOpen}
        onClose={handleMobileClose}
        ModalProps={{
          keepMounted: true, // Better mobile performance
        }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            width: 280,
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
            borderLeft: '1px solid rgba(124, 58, 237, 0.2)',
            boxSizing: 'border-box',
          },
        }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" color="primary.main" fontWeight={600}>
              Menu
            </Typography>
            <IconButton onClick={handleMobileClose} color="inherit">
              <Close />
            </IconButton>
          </Box>
          <Divider sx={{ mb: 2 }} />
          {renderMobileNavItems()}
          
          {/* Mobile auth section */}
          <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(124, 58, 237, 0.1)', borderRadius: 2 }}>
            <Typography variant="subtitle2" color="primary.main" gutterBottom>
              Quick Actions
            </Typography>
            <Button
              component={RouterLink}
              to="/character/create"
              variant="contained"
              fullWidth
              startIcon={<Person />}
              onClick={handleMobileClose}
              sx={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #581c87 0%, #7c3aed 100%)'
                }
              }}
            >
              Create Character
            </Button>
          </Box>
        </Box>
      </Drawer>

      {/* Profile Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleProfileMenuClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: {
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
            border: '1px solid rgba(124, 58, 237, 0.2)',
            borderRadius: 2,
            mt: 1,
            minWidth: 200
          }
        }}
      >
        <MenuItem onClick={handleProfileMenuClose} component={RouterLink} to="/profile">
          <ListItemIcon>
            <Person fontSize="small" />
          </ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem onClick={handleProfileMenuClose} component={RouterLink} to="/dashboard">
          <ListItemIcon>
            <Dashboard fontSize="small" />
          </ListItemIcon>
          Dashboard
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <Settings fontSize="small" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>
    </>
  );
};

export default Navbar;
