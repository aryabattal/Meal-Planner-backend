const jwt = require('jsonwebtoken');
const pool = require('../db/db');
const logger = require('../logger');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// Simple in-memory cache for user lookups
const userCache = new Map(); // key: username, value: { user, expiresAt }
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const authenticate = async (req, res, next) => {
  let token;
  const authHeader =
    req.headers['authorization'] || req.headers['Authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  } else if (req.headers['x-access-token']) {
    token = req.headers['x-access-token'];
  } else if (req.query.accessToken) {
    token = req.query.accessToken;
  } else if (req.body && req.body.accessToken) {
    token = req.body.accessToken;
  }

  if (!token) {
    logger.warn('No access token provided');
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const username = decoded.username;
    // Check cache first
    const cached = userCache.get(username);
    const now = Date.now();
    if (cached && cached.expiresAt > now) {
      req.user = cached.user;
      return next();
    }
    // Not cached or expired, query DB
    const result = await pool.query(
      'SELECT * FROM clients WHERE username = $1',
      [username]
    );
    if (result.rows.length === 0) {
      logger.warn('Access token username not found in DB', {
        username,
      });
      return res.status(401).json({ error: 'Invalid access token' });
    }
    req.user = result.rows[0];
    // Cache the user for future requests
    userCache.set(username, {
      user: result.rows[0],
      expiresAt: now + CACHE_TTL_MS,
    });
    next();
  } catch (err) {
    logger.warn('Invalid access token', { error: err.message });
    return res.status(401).json({ error: 'Invalid or expired access token' });
  }
};

module.exports = authenticate;
