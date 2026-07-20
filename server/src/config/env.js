import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Centralized environment configuration with validation.
 * Freezes the object to prevent runtime mutation.
 */
const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,

  // ─── MongoDB ─────────────────────────────────────
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/quantlens',

  // ─── Redis ───────────────────────────────────────
  REDIS_HOST: process.env.REDIS_HOST || '127.0.0.1',
  REDIS_PORT: parseInt(process.env.REDIS_PORT, 10) || 6379,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || '',

  // ─── External APIs ──────────────────────────────
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',

  // ─── CORS ────────────────────────────────────────
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // ─── Rate Limiting ──────────────────────────────
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
};

// ─── Validate required variables ───────────────────
const required = ['MONGODB_URI'];

const missing = required.filter((key) => !env[key]);
if (missing.length > 0) {
  throw new Error(
    `[QuantLens] Fatal: Missing required environment variables → ${missing.join(', ')}`
  );
}

export default Object.freeze(env);
