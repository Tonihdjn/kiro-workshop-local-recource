const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readDb, writeDb } = require('../db/store');
const { hashPassword, verifyPassword, signToken } = require('../middleware/auth');

const router = express.Router();

// POST /auth/register
router.post('/register', (req, res) => {
  try {
    const { username, email, password, displayName } = req.body || {};

    if (!username || !email || !password || !displayName) {
      return res.status(400).json({
        message: 'username, email, password, and displayName are required',
      });
    }

    const db = readDb();

    const existingUsername = db.users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (existingUsername) {
      return res.status(409).json({ message: 'Username is already taken' });
    }

    const existingEmail = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (existingEmail) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const timestamp = new Date().toISOString();
    const user = {
      id: uuidv4(),
      username: username.trim(),
      email: email.trim(),
      displayName: displayName.trim(),
      passwordHash: hashPassword(password),
      createdAt: timestamp,
      updatedAt: timestamp,
      followersCount: 0,
      followingCount: 0,
    };

    db.users.push(user);
    writeDb(db);

    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
      },
    });
  } catch (error) {
    console.error('Error registering user:', error);
    return res.status(500).json({
      message: 'Error registering user',
      error: error.message || 'Unknown error',
    });
  }
});

// POST /auth/login
router.post('/login', (req, res) => {
  try {
    const { email, username, password } = req.body || {};
    const identifier = (email || username || '').trim().toLowerCase();

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Username/email and password are required' });
    }

    const db = readDb();
    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === identifier ||
        u.email.toLowerCase() === identifier
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = signToken(user);

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
      },
    });
  } catch (error) {
    console.error('Error during login:', error);
    return res.status(401).json({
      message: 'Authentication failed',
      error: error.message || 'Unknown error',
    });
  }
});

module.exports = router;
