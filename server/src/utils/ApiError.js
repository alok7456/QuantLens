/**
 * Custom operational error class for the API layer.
 *
 * Extends the native Error with:
 * - HTTP status code
 * - isOperational flag (to distinguish from programmer errors in the global handler)
 * - Optional error code for client-side error mapping
 *
 * Usage:
 *   throw new ApiError(404, 'Stock not found', 'STOCK_NOT_FOUND');
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code
   * @param {string} message    - Human-readable error message
   * @param {string} [code]     - Machine-readable error code (e.g., 'VALIDATION_ERROR')
   * @param {boolean} [isOperational=true] - Whether this is an expected operational error
   */
  constructor(statusCode, message, code = 'INTERNAL_ERROR', isOperational = true) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;

    // Capture stack trace, excluding the constructor itself
    Error.captureStackTrace(this, this.constructor);
  }

  // ─── Factory methods for common HTTP errors ──────

  static badRequest(message = 'Bad request', code = 'BAD_REQUEST') {
    return new ApiError(400, message, code);
  }

  static unauthorized(message = 'Unauthorized', code = 'UNAUTHORIZED') {
    return new ApiError(401, message, code);
  }

  static forbidden(message = 'Forbidden', code = 'FORBIDDEN') {
    return new ApiError(403, message, code);
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new ApiError(404, message, code);
  }

  static conflict(message = 'Conflict', code = 'CONFLICT') {
    return new ApiError(409, message, code);
  }

  static tooManyRequests(message = 'Too many requests', code = 'RATE_LIMITED') {
    return new ApiError(429, message, code);
  }

  static internal(message = 'Internal server error', code = 'INTERNAL_ERROR') {
    return new ApiError(500, message, code, false);
  }
}

export default ApiError;
