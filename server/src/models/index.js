/**
 * Barrel export for all Mongoose models.
 * Import models from this file to ensure consistent model registration.
 *
 * Usage:
 *   import { Stock, PriceBucket } from '../models/index.js';
 */

export { default as Stock } from './Stock.js';
export { default as PriceBucket } from './PriceBucket.js';
