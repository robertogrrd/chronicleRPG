import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Link,
  IconButton,
  Divider,
  Chip,
  Tooltip
} from '@mui/material';
import {
  GitHub,
  Twitter,
  Email,
  Favorite,
  Star
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerSections = [
    {
      title: 'Product',
      links: [
        { text: 'Features', href: '/dashboard' },
        { text: 'Character Creator', href: '/character/create' },
        { text: 'AI Tools', href: '/ai-mod-creator' },
        { text: 'Mod Manager', href: '/mods' }
      ]
    },
    {
      title: 'Community',
      links: [
        { text: 'Social Hub', href: '/social' },
        { text: 'Collaboration', href: '/collaboration' },
        { text: 'Community', href: '/social' },
        { text: 'Support', href: '/support' }
      ]
    },
    {
      title: 'Resources',
      links: [
        { text: 'Documentation', href: '/docs' },
        { text: 'API Reference', href: '/api' },
        { text: 'Tutorials', href: '/tutorials' },
        { text: 'Blog', href: '/blog' }
      ]
    }
  ];

  const socialLinks = [
    { icon: <GitHub />, href: 'https://github.com/chronicle-rpg', label: 'GitHub' },
    { icon: <Twitter />, href: 'https://twitter.com/chronicle_rpg', label: 'Twitter' },
    { icon: <Star />, href: '/social', label: 'Community' },
    { icon: <Email />, href: 'mailto:contact@chronicle-rpg.com', label: 'Email' }
  ];

  return (
    <Box
      component="footer"
      sx={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        borderTop: '1px solid rgba(124, 58, 237, 0.2)',
        mt: 'auto',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '1px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(124, 58, 237, 0.5) 50%, transparent 100%)',
        }
      }}
    >
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Grid container spacing={4}>
          {/* Brand Section */}
          <Grid item xs={12} md={4}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Star sx={{ color: 'primary.main', mr: 1, fontSize: '2rem' }} />
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Chronicle
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3, lineHeight: 1.6 }}>
                The ultimate RPG companion application combining AI-powered content generation, 
                social features, and character management for the modern gamer.
              </Typography>
              
              {/* Social Links */}
              <Box sx={{ display: 'flex', gap: 1 }}>
                {socialLinks.map((social) => (
                  <motion.div key={social.label} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                    <Tooltip title={social.label} arrow>
                      <IconButton
                        component="a"
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{
                          color: 'text.secondary',
                          '&:hover': {
                            color: 'primary.main',
                            backgroundColor: 'rgba(124, 58, 237, 0.1)',
                          },
                        }}
                      >
                        {social.icon}
                      </IconButton>
                    </Tooltip>
                  </motion.div>
                ))}
              </Box>
            </motion.div>
          </Grid>

          {/* Footer Links */}
          {footerSections.map((section, index) => (
            <Grid item xs={12} sm={6} md={2} key={section.title}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Typography variant="h6" color="primary.main" gutterBottom sx={{ fontWeight: 600 }}>
                  {section.title}
                </Typography>
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                  {section.links.map((link) => (
                    <Box component="li" key={link.text} sx={{ mb: 1 }}>
                      <Link
                        href={link.href}
                        color="text.secondary"
                        sx={{
                          textDecoration: 'none',
                          '&:hover': {
                            color: 'primary.main',
                            textDecoration: 'underline',
                          },
                          transition: 'color 0.2s ease-in-out',
                        }}
                      >
                        {link.text}
                      </Link>
                    </Box>
                  ))}
                </Box>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 4, borderColor: 'rgba(124, 58, 237, 0.2)' }} />

        {/* Bottom Section */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between', 
          alignItems: { xs: 'center', sm: 'flex-start' },
          gap: 2
        }}>
          <Typography variant="body2" color="text.secondary">
            © {currentYear} Chronicle RPG Companion. All rights reserved.
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>
              Made with <Favorite sx={{ color: 'error.main', mx: 0.5, fontSize: '1rem' }} /> 
              by the Chronicle Team
            </Typography>
            <Chip
              label="v1.0.0"
              size="small"
              sx={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                color: 'white',
                fontSize: '0.7rem',
                height: 20
              }}
            />
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
