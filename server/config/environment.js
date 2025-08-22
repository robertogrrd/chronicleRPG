const crypto = require('crypto');

// Required environment variables
const REQUIRED_ENV_VARS = [
  'MONGODB_URI',
  'JWT_SECRET'
];

// Optional environment variables with defaults
const DEFAULT_ENV_VARS = {
  PORT: '5000',
  NODE_ENV: 'development',
  CLIENT_URL: 'http://localhost:3000',
  MAX_FILE_SIZE: '50mb',
  RATE_LIMIT_WINDOW_MS: '900000',
  RATE_LIMIT_MAX_REQUESTS: '1000'
};

/**
 * Validate environment configuration
 */
function validateEnvironment() {
  const errors = [];
  const warnings = [];

  // Check required variables
  for (const varName of REQUIRED_ENV_VARS) {
    if (!process.env[varName]) {
      errors.push(`Missing required environment variable: ${varName}`);
    }
  }

  // Validate JWT secret strength
  if (process.env.JWT_SECRET) {
    if (process.env.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters long for security');
    }
    
    if (process.env.JWT_SECRET === 'fallback_secret_key') {
      errors.push('JWT_SECRET is using the fallback value - this is a security risk!');
    }
  }

  // Validate MongoDB URI format
  if (process.env.MONGODB_URI && !process.env.MONGODB_URI.startsWith('mongodb://') && !process.env.MONGODB_URI.startsWith('mongodb+srv://')) {
    errors.push('MONGODB_URI must be a valid MongoDB connection string');
  }

  // Check for production readiness
  if (process.env.NODE_ENV === 'production') {
    if (process.env.MONGODB_URI === 'mongodb://localhost:27017/chronicle-rpg') {
      warnings.push('Using local MongoDB in production - consider using a cloud database');
    }
    
    if (process.env.CLIENT_URL === 'http://localhost:3000') {
      warnings.push('Using localhost CLIENT_URL in production');
    }
  }

  // Set defaults for missing optional variables
  for (const [varName, defaultValue] of Object.entries(DEFAULT_ENV_VARS)) {
    if (!process.env[varName]) {
      process.env[varName] = defaultValue;
      console.log(`⚠️  Setting default value for ${varName}: ${defaultValue}`);
    }
  }

  return { errors, warnings };
}

/**
 * Generate a secure JWT secret if needed
 */
function generateJWTSecret() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Get configuration object
 */
function getConfig() {
  return {
    port: parseInt(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    mongodb: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/chronicle-rpg'
    },
    jwt: {
      secret: process.env.JWT_SECRET || 'fallback_secret_key'
    },
    client: {
      url: process.env.CLIENT_URL || 'http://localhost:3000'
    },
    upload: {
      maxFileSize: process.env.MAX_FILE_SIZE || '50mb'
    },
    rateLimit: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000
    },
    apis: {
      nexusModsApiKey: process.env.NEXUS_API_KEY,
      steamApiKey: process.env.STEAM_API_KEY,
      githubApiKey: process.env.GITHUB_API_KEY
    },
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET
    },
    email: {
      service: process.env.EMAIL_SERVICE,
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  };
}

/**
 * Initialize and validate environment
 */
function initializeEnvironment() {
  console.log('🔧 Initializing environment configuration...');
  
  const { errors, warnings } = validateEnvironment();
  
  // Show warnings
  if (warnings.length > 0) {
    console.log('\n⚠️  Environment Warnings:');
    warnings.forEach(warning => console.log(`   - ${warning}`));
  }
  
  // Handle errors
  if (errors.length > 0) {
    console.error('\n❌ Environment Configuration Errors:');
    errors.forEach(error => console.error(`   - ${error}`));
    console.error('\n💡 Please check your .env file and fix the above issues.');
    process.exit(1);
  }
  
  console.log('✅ Environment configuration validated successfully');
  
  // Show current configuration (hide sensitive values)
  const config = getConfig();
  console.log('\n📋 Current Configuration:');
  console.log(`   - Environment: ${config.nodeEnv}`);
  console.log(`   - Port: ${config.port}`);
  console.log(`   - Database: ${config.mongodb.uri.replace(/\/\/.*@/, '//***:***@')}`);
  console.log(`   - JWT Secret: ${config.jwt.secret.substring(0, 8)}... (${config.jwt.secret.length} chars)`);
  console.log(`   - Client URL: ${config.client.url}`);
  
  return config;
}

module.exports = {
  validateEnvironment,
  generateJWTSecret,
  getConfig,
  initializeEnvironment
};