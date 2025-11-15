const rateLimit = require('express-rate-limit');
const { TOO_MANY_REQUESTS } = require('http-status-codes');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: message || 'Too many requests from this IP, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: TOO_MANY_REQUESTS
  });
};

const generalLimiter = createRateLimiter(
  15 * 60 * 1000,
  100,
  'Too many requests from this IP, please try again later'
);

const authLimiter = createRateLimiter(
  15 * 60 * 1000,
  5,
  'Too many login attempts, please try again after 15 minutes'
);

const strictLimiter = createRateLimiter(
  15 * 60 * 1000,
  20,
  'Too many requests, please slow down'
);

module.exports = {
  generalLimiter,
  authLimiter,
  strictLimiter
};

