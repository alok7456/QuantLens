import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

/**
 * Custom log format for development readability.
 * Production would typically use JSON format for log aggregators (ELK, Datadog).
 */
const devFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || message}`;
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  defaultMeta: { service: 'quantlens-api' },
  transports: [
    // ─── Console (always active) ────────────────────
    new winston.transports.Console({
      format: combine(colorize(), devFormat),
    }),

    // ─── Error log file ─────────────────────────────
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5 * 1024 * 1024, // 5MB
      maxFiles: 5,
      format: combine(timestamp(), winston.format.json()),
    }),

    // ─── Combined log file ──────────────────────────
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      format: combine(timestamp(), winston.format.json()),
    }),
  ],

  // Don't crash on uncaught logging errors
  exitOnError: false,
});

export default logger;
