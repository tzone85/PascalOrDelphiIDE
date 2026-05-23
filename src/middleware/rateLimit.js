import { rateBuckets } from '../services/cache.js';
import { config } from '../config/index.js';

function clientKey(req) {
  return (
    req.ip ||
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function take(bucketKey, limit) {
  const existing = rateBuckets.get(bucketKey);
  const count = existing ? existing + 1 : 1;
  rateBuckets.set(bucketKey, count);
  return count <= limit;
}

export function generalRateLimit(req, res, next) {
  const ok = take(`req:${clientKey(req)}`, config.PHOLANI_RATE_REQUEST_PER_MIN);
  if (!ok) {
    return res
      .status(429)
      .json({ success: false, error: 'Too many requests. Please wait a minute and try again.' });
  }
  return next();
}

export function compileRateLimit(req, res, next) {
  const ok = take(`compile:${clientKey(req)}`, config.PHOLANI_RATE_COMPILE_PER_MIN);
  if (!ok) {
    return res
      .status(429)
      .json({ success: false, error: 'Too many compile requests. Slow down a bit!' });
  }
  return next();
}
