const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const characterRoutes = require('./routes/characters');
const userRoutes = require('./routes/users');
const socialRoutes = require('./routes/social');
const journalRoutes = require('./routes/journal');
const modRoutes = require('./routes/mods');
const questRoutes = require('./routes/quests');
const analyticsRoutes = require('./routes/analytics');
const gameIntegrationRoutes = require('./routes/game-integration');

const app = express();
const PORT = process.env.PORT || 5000;

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chronicle-rpg';

mongoose.connect(MONGODB_URI)
.then(() => {
  console.log('✅ Connected to MongoDB successfully');
})
.catch((err) => {
  console.error('❌ MongoDB connection error:', err.message);
  console.log('💡 Make sure MongoDB is running or set MONGODB_URI in your .env file');
});

// Handle MongoDB connection events
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/characters', characterRoutes);
app.use('/api/users', userRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/mods', modRoutes);
app.use('/api/quests', questRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/game-integration', gameIntegrationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Chronicle RPG Companion API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize real-time collaboration service
const RealTimeCollaboration = require('./services/RealTimeCollaboration');
const realTimeCollaboration = new RealTimeCollaboration();

// Start server
const server = app.listen(PORT, () => {
  console.log(`🚀 Chronicle RPG Companion server running on port ${PORT}`);
  console.log(`📖 API Documentation: http://localhost:${PORT}/api/health`);
  
  // Initialize WebSocket server for real-time collaboration
  realTimeCollaboration.initialize(server);
  
  // Set up periodic cleanup
  setInterval(() => {
    realTimeCollaboration.cleanup();
  }, 5 * 60 * 1000); // Clean up every 5 minutes
});
