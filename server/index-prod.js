const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const mongoose = require('mongoose');
require('dotenv').config();

// Initialize and validate environment
const { initializeEnvironment } = require('./config/environment');
const config = initializeEnvironment();

const app = express();

mongoose.connect(config.mongodb.uri)
.then(() => {
  console.log('✅ Connected to MongoDB successfully');
})
.catch((err) => {
  console.error('❌ MongoDB connection error:', err.message);
  console.log('💡 Make sure MongoDB is running or set MONGODB_URI in your .env file');
  process.exit(1);
});

// Handle MongoDB connection events
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('MongoDB reconnected');
});

// Security middleware
app.use(helmet());
app.use(cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Logging
app.use(morgan('combined'));

// Body parsing
app.use(express.json({ limit: config.upload.maxFileSize }));
app.use(express.urlencoded({ extended: true, limit: config.upload.maxFileSize }));

// Serve static files from React build
app.use(express.static(path.join(__dirname, '../client/build')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/characters', require('./routes/characters'));
app.use('/api/mods', require('./routes/mods'));
app.use('/api/journal', require('./routes/journal'));
app.use('/api/social', require('./routes/social'));

app.use('/api/quests', require('./routes/quests'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/game-integration', require('./routes/game-integration'));
app.use('/api/collaboration', require('./routes/collaboration'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({ 
    status: 'OK', 
    message: 'Chronicle RPG Companion API is running',
    database: dbStatus,
    timestamp: new Date().toISOString()
  });
});

// Explicitly 404 any unknown API routes (prevents SPA fallback for /api/* like agents/scheduler)
app.all('/api/*', (req, res) => {
  return res.status(404).json({ error: 'Route not found' });
});

// Serve React app for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/build/index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Initialize real-time collaboration service
const RealTimeCollaboration = require('./services/RealTimeCollaboration');
const realTimeCollaboration = new RealTimeCollaboration();

// Start server
const server = app.listen(config.port, () => {
  console.log(`🚀 Chronicle RPG Companion running on port ${config.port}`);
  console.log(`🌐 Production server ready`);
  console.log(`🔗 Health check: http://localhost:${config.port}/api/health`);
  
  // Initialize WebSocket server for real-time collaboration
  realTimeCollaboration.initialize(server);
  
  // Set up periodic cleanup
  setInterval(() => {
    realTimeCollaboration.cleanup();
  }, 5 * 60 * 1000); // Clean up every 5 minutes
});
