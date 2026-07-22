/**
 * Wraps async route handlers / middleware to eliminate try-catch boilerplate.
 *
 * Without this, every controller would need:
 *   try { ... } catch (err) { next(err); }
 *
 * Usage:
 *   router.get('/stocks', asyncHandler(stockController.getAll));
 *
 * @param {Function} fn - Async express route handler (req, res, next) => Promise
 * @returns {Function}  - Wrapped handler that forwards errors to Express error middleware
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;

