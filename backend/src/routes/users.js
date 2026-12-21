const express = require('express');
const { readDb, writeDb } = require('../db/store');
const { requireAuth, sanitizeUser } = require('../middleware/auth');

const router = express.Router();

// All user routes require authentication
router.use(requireAuth);

// GET /users/:userId
router.get('/:userId', (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error('Error getting user profile:', error);
    return res.status(500).json({
      message: 'Error getting user profile',
      error: error.message || 'Unknown error',
    });
  }
});

// PUT /users/:userId
router.put('/:userId', (req, res) => {
  try {
    const userId = req.params.userId;

    if (userId !== req.user.id) {
      return res.status(403).json({ message: 'You can only update your own profile' });
    }

    const updates = req.body || {};
    const allowedFields = ['displayName', 'bio', 'avatarUrl'];
    const updateData = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateData[field] = updates[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const db = readDb();
    const user = db.users.find((u) => u.id === userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    Object.assign(user, updateData, { updatedAt: new Date().toISOString() });
    writeDb(db);

    return res.status(200).json({
      message: 'Profile updated successfully',
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    return res.status(500).json({
      message: 'Error updating user profile',
      error: error.message || 'Unknown error',
    });
  }
});

// POST /users/:userId/follow
router.post('/:userId/follow', (req, res) => {
  try {
    const followeeId = req.params.userId;
    const followerId = req.user.id;

    if (followeeId === followerId) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const db = readDb();
    const followee = db.users.find((u) => u.id === followeeId);
    const follower = db.users.find((u) => u.id === followerId);

    if (!followee) {
      return res.status(404).json({ message: 'User to follow not found' });
    }

    const existingFollow = db.follows.find(
      (f) => f.followerId === followerId && f.followeeId === followeeId
    );
    if (existingFollow) {
      return res.status(400).json({ message: 'You are already following this user' });
    }

    db.follows.push({
      followerId,
      followeeId,
      createdAt: new Date().toISOString(),
    });

    followee.followersCount = (followee.followersCount || 0) + 1;
    if (follower) {
      follower.followingCount = (follower.followingCount || 0) + 1;
    }

    writeDb(db);

    return res.status(200).json({
      message: 'Successfully followed user',
      followerId,
      followeeId,
    });
  } catch (error) {
    console.error('Error following user:', error);
    return res.status(500).json({
      message: 'Error following user',
      error: error.message || 'Unknown error',
    });
  }
});

// POST /users/:userId/unfollow
router.post('/:userId/unfollow', (req, res) => {
  try {
    const followeeId = req.params.userId;
    const followerId = req.user.id;

    const db = readDb();
    const followIndex = db.follows.findIndex(
      (f) => f.followerId === followerId && f.followeeId === followeeId
    );

    if (followIndex === -1) {
      return res.status(400).json({ message: 'You are not following this user' });
    }

    db.follows.splice(followIndex, 1);

    const followee = db.users.find((u) => u.id === followeeId);
    const follower = db.users.find((u) => u.id === followerId);

    if (followee) {
      followee.followersCount = Math.max(0, (followee.followersCount || 0) - 1);
    }
    if (follower) {
      follower.followingCount = Math.max(0, (follower.followingCount || 0) - 1);
    }

    writeDb(db);

    return res.status(200).json({
      message: 'Successfully unfollowed user',
      followerId,
      followeeId,
    });
  } catch (error) {
    console.error('Error unfollowing user:', error);
    return res.status(500).json({
      message: 'Error unfollowing user',
      error: error.message || 'Unknown error',
    });
  }
});

// GET /users/:userId/following
router.get('/:userId/following', (req, res) => {
  try {
    const followeeId = req.params.userId;
    const followerId = req.user.id;

    const db = readDb();
    const following = db.follows.some(
      (f) => f.followerId === followerId && f.followeeId === followeeId
    );

    return res.status(200).json({ following });
  } catch (error) {
    console.error('Error checking follow status:', error);
    return res.status(500).json({
      message: 'Error checking follow status',
      error: error.message || 'Unknown error',
    });
  }
});

module.exports = router;
