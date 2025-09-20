import dotenv from 'dotenv';
dotenv.config();


import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

// Routes
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profiles.js';
import jobRoutes from './routes/jobs.js';
import blockchainRoutes from './routes/blockchain.js';
import aiRoutes from './routes/ai.js';

// Middleware
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';

// Validate required environment variables
if (!process.env.PORT) console.warn('⚠️ PORT not set in .env, defaulting to 5000');
if (!process.env.NODE_ENV) console.warn('⚠️ NODE_ENV not set in .env, defaulting to development');
if (!process.env.MONGODB_URI) console.warn('⚠️ MONGODB_URI not set in .env');

// Config
const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Security middleware
app.use(helmet());
app.use(compression());

// CORS setup
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
  'http://localhost:5173',
  'http://localhost:3000'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Not allowed by CORS: ${origin}`));
    }
  },
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('dev'));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: NODE_ENV
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/blockchain', blockchainRoutes);
app.use('/api/ai', aiRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Database connection
const connectDB = async () => {
  try {
    console.log('🔌 Attempting MongoDB connection...');
    console.log(`MongoDB URI: ${process.env.MONGODB_URI ? '[HIDDEN]' : 'undefined'}`);

    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env');
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error('❌ Database connection error:', error.message);

    if (NODE_ENV !== 'production') {
      console.log('⚠️ Running in mock DB mode (development only)...');
      global.mockDB = { users: [], jobs: [], applications: [] };

      global.mockDB.jobs.push({
        _id: '1',
        title: 'Frontend Developer',
        company: 'TechCorp',
        description: 'We are looking for a skilled frontend developer.',
        skills: ['React', 'JavaScript', 'CSS'],
        location: 'New York',
        jobType: 'full-time',
        experienceLevel: 'mid',
        isRemote: true,
        budget: { min: 80000, max: 120000 },
        stats: { views: 120, applications: 15 }
      });

      console.log(`Mock database initialized with ${global.mockDB.jobs.length} sample jobs`);
      return false;
    } else {
      console.error('Database connection required in production mode');
      process.exit(1);
    }
  }
};

// Start server
const startServer = async () => {
  const dbConnected = await connectDB();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Environment: ${NODE_ENV}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    console.log(`🌐 API base URL: http://localhost:${PORT}/api`);

    if (!dbConnected) {
      console.log('⚠️ Warning: Server running without database connection');
    }
  });
};

startServer();

export default app;
