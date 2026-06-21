const express = require('express');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { uploadPostMedia } = require('../middleware/upload');
const { sendNotification } = require('../utils/notify');

const router = express.Router();

// @route   POST /api/posts
router.post('/', protect, uploadPostMedia.array('media', 4), async (req, res, next) => {
  try {
    const media = (req.files || []).map((f) => `/uploads/posts/${f.filename}`);
    const post = await Post.create({ author: req.user._id, caption: req.body.caption || '', media });
    const populated = await post.populate('author', 'name username avatar');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/posts/feed
// @desc    Posts from people the user follows, plus their own, newest first
router.get('/feed', protect, async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const authorIds = [...req.user.following, req.user._id];

    const posts = await Post.find({ author: { $in: authorIds } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('author', 'name username avatar');

    res.json({
      posts: posts.map((p) => ({
        ...p.toObject(),
        likeCount: p.likes.length,
        likedByMe: p.likes.some((l) => String(l) === String(req.user._id)),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/posts/user/:userId
router.get('/user/:userId', protect, async (req, res, next) => {
  try {
    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .populate('author', 'name username avatar');

    res.json(
      posts.map((p) => ({
        ...p.toObject(),
        likeCount: p.likes.length,
        likedByMe: p.likes.some((l) => String(l) === String(req.user._id)),
      }))
    );
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/posts/:id/like
router.post('/:id/like', protect, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const alreadyLiked = post.likes.some((l) => String(l) === String(req.user._id));
    if (alreadyLiked) {
      post.likes = post.likes.filter((l) => String(l) !== String(req.user._id));
    } else {
      post.likes.push(req.user._id);
    }
    await post.save();

    if (!alreadyLiked) {
      await sendNotification({ recipient: post.author, sender: req.user._id, type: 'like', post: post._id });
    }

    res.json({ liked: !alreadyLiked, likeCount: post.likes.length });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/posts/:id/comments
router.get('/:id/comments', protect, async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .sort({ createdAt: 1 })
      .populate('author', 'name username avatar');
    res.json(comments);
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/posts/:id/comments
router.post('/:id/comments', protect, async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text required' });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = await Comment.create({ post: post._id, author: req.user._id, text: text.trim() });
    post.commentCount += 1;
    await post.save();

    await sendNotification({ recipient: post.author, sender: req.user._id, type: 'comment', post: post._id });

    const populated = await comment.populate('author', 'name username avatar');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// @route   DELETE /api/posts/:id
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }
    await post.deleteOne();
    await Comment.deleteMany({ post: post._id });
    res.json({ message: 'Post deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
