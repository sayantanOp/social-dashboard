const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');
const { sendNotification } = require('../utils/notify');

const router = express.Router();

// @route   GET /api/users/search?q=
router.get('/search', protect, async (req, res, next) => {
  try {
    const { q = '' } = req.query;
    if (!q.trim()) return res.json([]);
    const users = await User.find({
      $or: [{ username: new RegExp(q, 'i') }, { name: new RegExp(q, 'i') }],
      _id: { $ne: req.user._id },
    })
      .select('name username avatar bio')
      .limit(10);
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/users/:username
router.get('/:username', protect, async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({
      ...user.toSafeObject(),
      isFollowing: user.followers.some((f) => String(f) === String(req.user._id)),
      isSelf: String(user._id) === String(req.user._id),
    });
  } catch (err) {
    next(err);
  }
});

// @route   PUT /api/users/me/profile
// @desc    Update own profile (name, bio, avatar)
router.put('/me/profile', protect, uploadAvatar.single('avatar'), async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.bio !== undefined) updates.bio = req.body.bio;
    if (req.file) updates.avatar = `/uploads/avatars/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json(user.toSafeObject());
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (String(targetId) === String(req.user._id)) {
      return res.status(400).json({ message: "You can't follow yourself" });
    }

    const target = await User.findById(targetId);
    if (!target) return res.status(404).json({ message: 'User not found' });

    const alreadyFollowing = target.followers.some((f) => String(f) === String(req.user._id));

    if (alreadyFollowing) {
      target.followers = target.followers.filter((f) => String(f) !== String(req.user._id));
      req.user.following = req.user.following.filter((f) => String(f) !== String(targetId));
    } else {
      target.followers.push(req.user._id);
      req.user.following.push(targetId);
    }

    await target.save();
    await req.user.save();

    if (!alreadyFollowing) {
      await sendNotification({ recipient: targetId, sender: req.user._id, type: 'follow' });
    }

    res.json({ following: !alreadyFollowing, followerCount: target.followers.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
