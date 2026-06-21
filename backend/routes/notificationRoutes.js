const express = require('express');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const { client } = require('../config/redis');

const router = express.Router();

// @route   GET /api/notifications
router.get('/', protect, async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('sender', 'name username avatar')
      .populate('post', 'media');
    res.json(notifications);
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/notifications/unread-count
// @desc    Reads from the Redis counter maintained in utils/notify.js for
//          a fast badge check; falls back to a MongoDB count if the Redis
//          key doesn't exist yet (e.g. fresh account, cache cleared).
router.get('/unread-count', protect, async (req, res, next) => {
  try {
    const cached = await client.get(`notifications:unread:${req.user._id}`);
    if (cached !== null) {
      return res.json({ count: Number(cached) });
    }
    const count = await Notification.countDocuments({ recipient: req.user._id, read: false });
    await client.set(`notifications:unread:${req.user._id}`, count);
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

// @route   PUT /api/notifications/mark-read
router.put('/mark-read', protect, async (req, res, next) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
    await client.set(`notifications:unread:${req.user._id}`, 0);
    res.json({ message: 'Marked all as read' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
