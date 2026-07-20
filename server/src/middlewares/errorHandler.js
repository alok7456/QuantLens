import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';

/**
 * Global error handling middleware.
 *
 * Distinguishes between:
 *   1. Operational errors (ApiError) → Known, expected errors → send error response
 *   2. Mongoose validation errors    → Schema constraint violations → 400
 *   3. Mongoose cast errors          → Invalid ObjectId etc. → 400
 *   4. Mongoose duplicate key        → 11000 error code → 409
 *   5. Programmer errors             → Bugs → 500 with generic message (don't leak internals)
 */

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  let error = { ...err, message: err.message, stack: err.stack };

  // ─── Mongoose: Validation Error ────────────────────────
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    error = new ApiError(400, `Validation failed: ${messages.join('. ')}`, 'VALIDATION_ERROR');
  }

  // ─── Mongoose: Cast Error (bad ObjectId, etc.) ─────────
  if (err.name === 'CastError') {
    error = new ApiError(400, `Invalid ${err.path}: ${err.value}`, 'CAST_ERROR');
  }

  // ─── Mongoose: Duplicate Key ──────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(', ');
    error = new ApiError(409, `Duplicate value for field: ${field}`, 'DUPLICATE_KEY');
  }

  // ─── JSON Syntax Error (malformed request body) ───────
  if (err.type === 'entity.parse.failed') {
    error = new ApiError(400, 'Invalid JSON in request body', 'PARSE_ERROR');
  }

  // ─── Determine status code and message ────────────────
  const statusCode = error.statusCode || 500;
  const isOperational = error instanceof ApiError ? error.isOperational : false;

  // Log the error
  if (statusCode >= 500 || !isOperational) {
    logger.error('Unhandled error:', {
      message: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
    });
  } else {
    logger.warn(`Operational error [${statusCode}]: ${error.message}`);
  }

  // ─── Send response ───────────────────────────────────
  res.status(statusCode).json({
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: isOperational || statusCode < 500
        ? error.message
        : 'An unexpected error occurred. Please try again later.',
      // Include stack trace only in development
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
};

export default errorHandler;
