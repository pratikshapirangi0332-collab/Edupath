const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { readDb, sanitizeUser } = require('../store/jsonStore');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.query && typeof req.query.token === 'string') {
    return req.query.token;
  }
  return null;
}

function protect(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const db = readDb();
    const user = db.users.find((u) => u._id === decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User account not found.' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const db = readDb();
    const user = db.users.find((u) => u._id === decoded.id);
    if (user) {
      req.user = sanitizeUser(user);
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }
  next();
}

module.exports = { protect, optionalAuth, requireAdmin };
