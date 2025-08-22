import React from 'react';
import { Box, Typography, CircularProgress, Paper } from '@mui/material';
import { motion } from 'framer-motion';
import { AutoAwesome, Star } from '@mui/icons-material';

const LoadingSpinner = ({ 
  message = 'Loading...', 
  size = 'medium',
  showIcon = true,
  variant = 'default'
}) => {
  const sizeMap = {
    small: { spinner: 24, icon: 32, text: 'body2' },
    medium: { spinner: 40, icon: 48, text: 'body1' },
    large: { spinner: 60, icon: 64, text: 'h6' }
  };

  const currentSize = sizeMap[size];

  const variants = {
    default: {
      initial: { opacity: 0, scale: 0.8 },
      animate: { opacity: 1, scale: 1 },
      transition: { duration: 0.5 }
    },
    pulse: {
      initial: { opacity: 0, scale: 0.8 },
      animate: { 
        opacity: [0, 1, 0.8, 1], 
        scale: [0.8, 1, 0.95, 1] 
      },
      transition: { 
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut"
      }
    },
    bounce: {
      initial: { y: -20, opacity: 0 },
      animate: { 
        y: [0, -10, 0],
        opacity: 1
      },
      transition: { 
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  };

  const renderContent = () => {
    switch (variant) {
      case 'rpg':
        return (
          <Box sx={{ textAlign: 'center' }}>
            <motion.div
              initial="initial"
              animate="animate"
              variants={variants.pulse}
            >
              <Star 
                sx={{ 
                  fontSize: currentSize.icon * 1.5, 
                  color: 'primary.main',
                  mb: 2,
                  filter: 'drop-shadow(0 0 20px rgba(124, 58, 237, 0.5))'
                }} 
              />
            </motion.div>
            <Typography 
              variant={currentSize.text} 
              color="primary.main" 
              sx={{ fontWeight: 600, mb: 2 }}
            >
              Chronicle RPG
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Preparing your adventure...
            </Typography>
            <CircularProgress 
              size={currentSize.spinner} 
              sx={{ 
                color: 'primary.main',
                filter: 'drop-shadow(0 0 10px rgba(124, 58, 237, 0.3))'
              }} 
            />
          </Box>
        );

      case 'ai':
        return (
          <Box sx={{ textAlign: 'center' }}>
            <motion.div
              initial="initial"
              animate="animate"
              variants={variants.bounce}
            >
              <AutoAwesome 
                sx={{ 
                  fontSize: currentSize.icon * 1.5, 
                  color: 'secondary.main',
                  mb: 2,
                  filter: 'drop-shadow(0 0 20px rgba(245, 158, 11, 0.5))'
                }} 
              />
            </motion.div>
            <Typography 
              variant={currentSize.text} 
              color="secondary.main" 
              sx={{ fontWeight: 600, mb: 2 }}
            >
              AI Processing
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Analyzing your request...
            </Typography>
            <CircularProgress 
              size={currentSize.spinner} 
              sx={{ 
                color: 'secondary.main',
                filter: 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.3))'
              }} 
            />
          </Box>
        );

      default:
        return (
          <Box sx={{ textAlign: 'center' }}>
            {showIcon && (
              <motion.div
                initial="initial"
                animate="animate"
                variants={variants.default}
              >
                <AutoAwesome 
                  sx={{ 
                    fontSize: currentSize.icon, 
                    color: 'primary.main',
                    mb: 2 
                  }} 
                />
              </motion.div>
            )}
            <Typography 
              variant={currentSize.text} 
              color="text.primary" 
              sx={{ mb: 2, fontWeight: 500 }}
            >
              {message}
            </Typography>
            <CircularProgress 
              size={currentSize.spinner} 
              sx={{ color: 'primary.main' }} 
            />
          </Box>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Paper
        elevation={3}
        sx={{
          p: 4,
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
          border: '1px solid rgba(124, 58, 237, 0.2)',
          borderRadius: 3,
          minWidth: 200,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        {renderContent()}
      </Paper>
    </motion.div>
  );
};

export default LoadingSpinner;
