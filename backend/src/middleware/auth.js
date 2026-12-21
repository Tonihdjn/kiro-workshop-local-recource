const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { readDb } = require('../db/store');

const JWT_SECRET = process.env.JWT_SECRET || 'local-workshop-dev-secret';
const TOKEN_EXPIRES_IN = '7d';

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
};

const verifyPassword = (password, storedHash) => {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const keyBuffer = Buffer.from(key, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
};

const signToken = (user) => {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRES_IN }
  );
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const { passwordHash, password, ...safeUser } = user;
  return safeUser;
};

const requireAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader) {
      return res.status(401).json({ message: 'Missing authorization token' });
    }

    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
    const payload = jwt.verify(token, JWT_SECRET);

    const db = readDb();
    const user = db.users.find(
      (u) => u.id === payload.sub || u.username === payload.username
    );

    if (!user) {
      return res.status(401).json({ message: 'User not found in database' });
    }

    req.user = {
      id: user.id,
      username: user.username,
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Authentication failed',
      error: error.message || 'Invalid token',
    });
  }
};

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  sanitizeUser,
  requireAuth,
};
