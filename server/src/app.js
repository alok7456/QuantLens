import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import env from './config/env.js';
import apiRoutes from './routes/index.js';
import errorHandler from './middlewares/errorHandler.js';
import ApiError from './utils/ApiError.js';
import logger from './utils/logger.js';

/**
 * ═══════════════════════════════════════════════════════════════
 *  Express Application Factory
 * ═══════════════════════════════════════════════════════════════
 *
 * Separated from server.js so the app can be imported independently
 * for integration testing without starting the HTTP listener.
 */

const app = express();

// ═══════════════════════════════════════════════════════════════
//  Security Middleware
// ═══════════════════════════════════════════════════════════════

// Helmet: sets security-related HTTP headers (CSP, X-Frame-Options, etc.)
app.use(helmet());

// CORS: restrict cross-origin access to trusted frontend origin
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// HPP: protect against HTTP parameter pollution
app.use(hpp());

// Rate limiting: prevent brute-force / DDoS on API endpoints
const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false,  // Disable `X-RateLimit-*` headers
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please try again later.',
    },
  },
});
app.use('/api', limiter);

// ═══════════════════════════════════════════════════════════════
//  Body Parsing & Compression
// ═══════════════════════════════════════════════════════════════

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// ═══════════════════════════════════════════════════════════════
//  Request Logging
// ═══════════════════════════════════════════════════════════════

// Morgan → Winston stream for unified logging
const morganStream = {
  write: (message) => logger.http(message.trim()),
};

app.use(
  morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', {
    stream: morganStream,
    // Skip logging for health check endpoints to reduce noise
    skip: (req) => req.originalUrl.includes('/health'),
  })
);

// ═══════════════════════════════════════════════════════════════
//  API Routes
// ═══════════════════════════════════════════════════════════════

app.use('/api', apiRoutes);

// Root route — service info
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'QuantLens API',
      version: '1.0.0',
      description: 'Multi-Factor Stock Screener & AI Analytics Engine',
      documentation: '/api/v1/health',
    },
  });
});

// ═══════════════════════════════════════════════════════════════
//  404 Handler — Must be AFTER all route definitions
// ═══════════════════════════════════════════════════════════════

app.use((req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

// ═══════════════════════════════════════════════════════════════
//  Global Error Handler — Must be the LAST middleware
// ═══════════════════════════════════════════════════════════════

app.use(errorHandler);

export default app;
