const { UNAUTHORIZED, FORBIDDEN } = require('http-status-codes');
const { verifyToken } = require('../utils/jwt');

const BEARER_PREFIX = 'Bearer ';
const TOKEN_START_INDEX = 7;

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
      return res.status(UNAUTHORIZED).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(TOKEN_START_INDEX);
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(UNAUTHORIZED).json({ error: 'Invalid or expired token' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(UNAUTHORIZED).json({ error: 'Authentication failed' });
  }
};

const authorize = (...allowedTypes) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(UNAUTHORIZED).json({ error: 'Authentication required' });
    }

    if (!allowedTypes.includes(req.user.type)) {
      return res.status(FORBIDDEN).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorize
};

