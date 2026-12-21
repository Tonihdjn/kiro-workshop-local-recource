const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readDb, writeDb } = require('../db/store');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const MAX_CONTENT_LENGTH = 280;

// All post routes require authentication
router.use(requireAuth);

// GET /posts
router.get('/', (req, res) => {
  try {
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const sortBy = req.query.sortBy || 'newest';
    const userId = req.query.userId || null;

    let offset = 0;
    if (req.query.nextToken) {
      try {
        const parsed = JSON.parse(decodeURIComponent(req.query.nextToken));
        if (parsed && typeof parsed.offset === 'number' && parsed.offset >= 0) {
          offset = parsed.offset;
        }
      } catch {
        offset = 0;
      }
    }

    const db = readDb();
    let posts = [...db.posts];

    if (userId) {
      posts = posts.filter((p) => p.userId === userId);
    }

    if (sortBy === 'popular') {
      posts.sort(
        (a, b) =>
          (b.likesCount || 0) - (a.likesCount || 0) ||
          new Date(b.createdAt) - new Date(a.createdAt)
      );
    } else {
      posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const pagedPosts = posts.slice(offset, offset + limit);
    const hasMore = offset + limit < posts.length;
    const nextToken = hasMore
      ? encodeURIComponent(JSON.stringify({ offset: offset + limit }))
      : null;

    return res.status(200).json({
      posts: pagedPosts,
      nextToken,
    });
  } catch (error) {
    console.error('Error getting posts:', error);
    return res.status(500).json({
      message: 'Error getting posts',
      error: error.message || 'Unknown error',
    });
  }
});

// GET /posts/:postId
router.get('/:postId', (req, res) => {
  try {
    const db = readDb();
    const post = db.posts.find((p) => p.id === req.params.postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    return res.status(200).json({ post });
  } catch (error) {
    console.error('Error getting post:', error);
    return res.status(500).json({
      message: 'Error getting post',
      error: error.message || 'Unknown error',
    });
  }
});

// POST /posts
router.post('/', (req, res) => {
  try {
    const { content } = req.body || {};

    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Post content cannot be empty' });
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({
        message: `Post content cannot exceed ${MAX_CONTENT_LENGTH} characters`,
      });
    }

    const db = readDb();
    const timestamp = new Date().toISOString();
    const post = {
      id: uuidv4(),
      userId: req.user.id,
      content,
      createdAt: timestamp,
      updatedAt: timestamp,
      likesCount: 0,
      commentsCount: 0,
    };

    db.posts.push(post);
    writeDb(db);

    return res.status(201).json({
      message: 'Post created successfully',
      post,
    });
  } catch (error) {
    console.error('Error creating post:', error);
    return res.status(500).json({
      message: 'Error creating post',
      error: error.message || 'Unknown error',
    });
  }
});

// PUT /posts/:postId
router.put('/:postId', (req, res) => {
  try {
    const { content } = req.body || {};

    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Post content cannot be empty' });
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({
        message: `Post content cannot exceed ${MAX_CONTENT_LENGTH} characters`,
      });
    }

    const db = readDb();
    const post = db.posts.find((p) => p.id === req.params.postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.userId !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own posts' });
    }

    post.content = content;
    post.updatedAt = new Date().toISOString();
    writeDb(db);

    return res.status(200).json({
      message: 'Post updated successfully',
      post,
    });
  } catch (error) {
    console.error('Error updating post:', error);
    return res.status(500).json({
      message: 'Error updating post',
      error: error.message || 'Unknown error',
    });
  }
});

// DELETE /posts/:postId
router.delete('/:postId', (req, res) => {
  try {
    const db = readDb();
    const index = db.posts.findIndex((p) => p.id === req.params.postId);

    if (index === -1) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (db.posts[index].userId !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own posts' });
    }

    db.posts.splice(index, 1);
    db.likes = db.likes.filter((l) => l.postId !== req.params.postId);
    writeDb(db);

    return res.status(200).json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    return res.status(500).json({
      message: 'Error deleting post',
      error: error.message || 'Unknown error',
    });
  }
});

// POST /posts/:postId/like
router.post('/:postId/like', (req, res) => {
  try {
    const postId = req.params.postId;
    const userId = req.user.id;

    const db = readDb();
    const post = db.posts.find((p) => p.id === postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const existingLike = db.likes.find(
      (l) => l.userId === userId && l.postId === postId
    );
    if (existingLike) {
      return res.status(400).json({ message: 'You have already liked this post' });
    }

    db.likes.push({
      userId,
      postId,
      createdAt: new Date().toISOString(),
    });
    post.likesCount = (post.likesCount || 0) + 1;
    writeDb(db);

    return res.status(200).json({
      message: 'Successfully liked post',
      post,
    });
  } catch (error) {
    console.error('Error liking post:', error);
    return res.status(500).json({
      message: 'Error liking post',
      error: error.message || 'Unknown error',
    });
  }
});

// POST /posts/:postId/unlike
router.post('/:postId/unlike', (req, res) => {
  try {
    const postId = req.params.postId;
    const userId = req.user.id;

    const db = readDb();
    const post = db.posts.find((p) => p.id === postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const likeIndex = db.likes.findIndex(
      (l) => l.userId === userId && l.postId === postId
    );
    if (likeIndex === -1) {
      return res.status(400).json({ message: 'You have not liked this post' });
    }

    db.likes.splice(likeIndex, 1);
    post.likesCount = Math.max(0, (post.likesCount || 0) - 1);
    writeDb(db);

    return res.status(200).json({
      message: 'Successfully unliked post',
      post,
    });
  } catch (error) {
    console.error('Error unliking post:', error);
    return res.status(500).json({
      message: 'Error unliking post',
      error: error.message || 'Unknown error',
    });
  }
});

module.exports = router;
