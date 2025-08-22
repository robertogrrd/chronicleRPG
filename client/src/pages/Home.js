import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Stack,
  Chip,
  useTheme,
  useMediaQuery,
  Paper,
  Avatar,
  Divider
} from '@mui/material';
import {
  AutoAwesome,
  Group,
  Book,
  TrendingUp,
  Psychology,
  Public,
  Star,
  PlayArrow,
  ArrowForward,
  CheckCircle,
  EmojiEvents,
  School
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Home = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const features = [
    {
      icon: <AutoAwesome sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: 'AI-Powered Quest Generation',
      description: 'Get personalized side quests and storylines based on your character build and play style.',
      color: 'primary',
      gradient: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)'
    },
    {
      icon: <Group sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: 'Cross-Game Character Portfolio',
      description: 'Track and analyze characters across multiple RPGs with intelligent build recommendations.',
      color: 'secondary',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)'
    },
    {
      icon: <Public sx={{ fontSize: 40, color: 'success.main' }} />,
      title: 'RPG Social Discovery',
      description: 'Connect with fellow RPG enthusiasts, share builds, and discover new content.',
      color: 'success',
      gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)'
    },
    {
      icon: <Book sx={{ fontSize: 40, color: 'warning.main' }} />,
      title: 'Interactive RPG Journal',
      description: 'Automatically capture and organize your RPG narratives and decision trees.',
      color: 'warning',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)'
    },
    {
      icon: <TrendingUp sx={{ fontSize: 40, color: 'info.main' }} />,
      title: 'Completion Optimizer',
      description: 'Intelligent game management with optimal path algorithms and missable content alerts.',
      color: 'info',
      gradient: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)'
    },
    {
      icon: <Psychology sx={{ fontSize: 40, color: 'error.main' }} />,
      title: 'Smart Recommendations',
      description: 'Machine learning algorithms analyze your preferences for personalized gaming experiences.',
      color: 'error',
      gradient: 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)'
    }
  ];

  const stats = [
    { label: 'Active Users', value: '10K+', icon: <Group /> },
    { label: 'Characters Created', value: '50K+', icon: <AutoAwesome /> },
    { label: 'AI Quests Generated', value: '100K+', icon: <Psychology /> },
    { label: 'Mods Managed', value: '25K+', icon: <TrendingUp /> }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: 0.6
      }
    }
  };

  const cardVariants = {
    hidden: { y: 20, opacity: 0, scale: 0.95 },
    visible: {
      y: 0,
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5
      }
    },
    hover: {
      y: -8,
      scale: 1.02,
      transition: {
        duration: 0.3
      }
    }
  };

  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(245, 158, 11, 0.1) 100%)',
          py: { xs: 8, md: 12 },
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 20% 80%, rgba(124, 58, 237, 0.05) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.05) 0%, transparent 50%)',
            pointerEvents: 'none',
          }
        }}
      >
        <Container maxWidth="lg">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            <Grid container spacing={4} alignItems="center">
              <Grid item xs={12} md={6}>
                <motion.div variants={itemVariants}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Star sx={{ color: 'primary.main', mr: 1, fontSize: '2rem' }} />
                    <Chip
                      label="AI-Powered RPG Companion"
                      color="primary"
                      sx={{
                        background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                        color: 'white',
                        fontWeight: 600
                      }}
                    />
                  </Box>
                  
                  <Typography
                    variant="h2"
                    component="h1"
                    gutterBottom
                    sx={{
                      fontWeight: 800,
                      background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      mb: 3
                    }}
                  >
                    Chronicle
                  </Typography>
                  
                  <Typography
                    variant="h4"
                    color="text.secondary"
                    gutterBottom
                    sx={{ mb: 3, lineHeight: 1.4 }}
                  >
                    The ultimate RPG companion that brings your characters to life with AI-powered tools and social features.
                  </Typography>
                  
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ mb: 4, lineHeight: 1.6, fontSize: '1.1rem' }}
                  >
                    Create, manage, and optimize your RPG characters across multiple games. 
                    Generate quests, track progress, and connect with fellow gamers.
                  </Typography>
                  
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <Button
                      component={RouterLink}
                      to="/character/create"
                      variant="contained"
                      size="large"
                      startIcon={<PlayArrow />}
                      sx={{
                        py: 1.5,
                        px: 4,
                        fontSize: '1.1rem',
                        background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #581c87 0%, #7c3aed 100%)',
                          transform: 'translateY(-2px)',
                          boxShadow: '0 8px 25px rgba(124, 58, 237, 0.4)'
                        },
                        transition: 'all 0.3s ease-in-out'
                      }}
                    >
                      Start Your Journey
                    </Button>
                    <Button
                      component={RouterLink}
                      to="/dashboard"
                      variant="outlined"
                      size="large"
                      endIcon={<ArrowForward />}
                      sx={{
                        py: 1.5,
                        px: 4,
                        fontSize: '1.1rem',
                        borderWidth: '2px',
                        '&:hover': {
                          borderWidth: '2px',
                          backgroundColor: 'rgba(124, 58, 237, 0.1)',
                          transform: 'translateY(-2px)'
                        },
                        transition: 'all 0.3s ease-in-out'
                      }}
                    >
                      Explore Dashboard
                    </Button>
                  </Stack>
                </motion.div>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <motion.div
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.3 }}
                >
                  <Paper
                    elevation={8}
                    sx={{
                      p: 4,
                      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                      border: '1px solid rgba(124, 58, 237, 0.2)',
                      borderRadius: 4,
                      position: 'relative',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: -2,
                        left: -2,
                        right: -2,
                        bottom: -2,
                        background: 'linear-gradient(135deg, #7c3aed, #a855f7, #f59e0b, #7c3aed)',
                        borderRadius: 4,
                        zIndex: -1,
                        animation: 'gradientShift 3s ease infinite',
                      }
                    }}
                  >
                    <Box sx={{ textAlign: 'center' }}>
                      <Avatar
                        sx={{
                          width: 80,
                          height: 80,
                          mx: 'auto',
                          mb: 2,
                          background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                          fontSize: '2rem'
                        }}
                      >
                        <AutoAwesome />
                      </Avatar>
                      <Typography variant="h5" gutterBottom color="primary.main" fontWeight={600}>
                        AI Character Assistant
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Your personal AI companion for RPG adventures
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Chip label="Quest Generation" size="small" color="primary" />
                        <Chip label="Build Optimization" size="small" color="secondary" />
                        <Chip label="Smart Analytics" size="small" color="success" />
                      </Box>
                    </Box>
                  </Paper>
                </motion.div>
              </Grid>
            </Grid>
          </motion.div>
        </Container>
      </Box>

      {/* Stats Section */}
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
        >
          <Grid container spacing={3}>
            {stats.map((stat, index) => (
              <Grid item xs={6} md={3} key={stat.label}>
                <motion.div variants={itemVariants}>
                  <Paper
                    elevation={2}
                    sx={{
                      p: 3,
                      textAlign: 'center',
                      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                      border: '1px solid rgba(124, 58, 237, 0.1)',
                      borderRadius: 3,
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)',
                        border: '1px solid rgba(124, 58, 237, 0.3)',
                      },
                      transition: 'all 0.3s ease-in-out'
                    }}
                  >
                    <Avatar
                      sx={{
                        width: 60,
                        height: 60,
                        mx: 'auto',
                        mb: 2,
                        background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                        color: 'white'
                      }}
                    >
                      {stat.icon}
                    </Avatar>
                    <Typography variant="h4" color="primary.main" fontWeight={700} gutterBottom>
                      {stat.value}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {stat.label}
                    </Typography>
                  </Paper>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </motion.div>
      </Container>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={containerVariants}
        >
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <motion.div variants={itemVariants}>
              <Typography
                variant="h3"
                gutterBottom
                sx={{
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 2
                }}
              >
                Powerful Features
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
                Everything you need to enhance your RPG experience, powered by cutting-edge AI technology
              </Typography>
            </motion.div>
          </Box>
          
          <Grid container spacing={4}>
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} lg={4} key={feature.title}>
                <motion.div
                  variants={cardVariants}
                  whileHover="hover"
                >
                  <Card
                    sx={{
                      height: '100%',
                      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                      border: '1px solid rgba(124, 58, 237, 0.15)',
                      borderRadius: 3,
                      '&:hover': {
                        border: '1px solid rgba(124, 58, 237, 0.4)',
                      },
                      transition: 'all 0.3s ease-in-out'
                    }}
                  >
                    <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                      <Box
                        sx={{
                          width: 80,
                          height: 80,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          mb: 3,
                          background: feature.gradient,
                          color: 'white'
                        }}
                      >
                        {feature.icon}
                      </Box>
                      
                      <Typography variant="h6" gutterBottom fontWeight={600} sx={{ mb: 2 }}>
                        {feature.title}
                      </Typography>
                      
                      <Typography variant="body2" color="text.secondary" sx={{ flex: 1, lineHeight: 1.6 }}>
                        {feature.description}
                      </Typography>
                      
                      <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CheckCircle sx={{ color: 'success.main', fontSize: '1.2rem' }} />
                        <Typography variant="body2" color="success.main" fontWeight={500}>
                          Available Now
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </motion.div>
      </Container>

      {/* CTA Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(245, 158, 11, 0.1) 100%)',
          py: 8,
          position: 'relative'
        }}
      >
        <Container maxWidth="md">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <Box sx={{ textAlign: 'center' }}>
              <EmojiEvents sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography
                variant="h3"
                gutterBottom
                sx={{
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 3
                }}
              >
                Ready to Begin Your Adventure?
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
                Join thousands of RPG enthusiasts who are already using Chronicle to enhance their gaming experience.
              </Typography>
              
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
                <Button
                  component={RouterLink}
                  to="/register"
                  variant="contained"
                  size="large"
                  startIcon={<School />}
                  sx={{
                    py: 1.5,
                    px: 4,
                    fontSize: '1.1rem',
                    background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #581c87 0%, #7c3aed 100%)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 25px rgba(124, 58, 237, 0.4)'
                    },
                    transition: 'all 0.3s ease-in-out'
                  }}
                >
                  Get Started Free
                </Button>
                <Button
                  component={RouterLink}
                  to="/gallery"
                  variant="outlined"
                  size="large"
                  endIcon={<ArrowForward />}
                  sx={{
                    py: 1.5,
                    px: 4,
                    fontSize: '1.1rem',
                    borderWidth: '2px',
                    '&:hover': {
                      borderWidth: '2px',
                      backgroundColor: 'rgba(124, 58, 237, 0.1)',
                      transform: 'translateY(-2px)'
                    },
                    transition: 'all 0.3s ease-in-out'
                  }}
                >
                  View Gallery
                </Button>
              </Stack>
            </Box>
          </motion.div>
        </Container>
      </Box>

      <style jsx>{`
        @keyframes gradientShift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </Box>
  );
};

export default Home;
