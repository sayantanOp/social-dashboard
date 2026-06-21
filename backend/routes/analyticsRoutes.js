const express = require('express');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { protect } = require('../middleware/auth');

const router = express.Router();

function lastNDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

function fillSeries(days, countsByDate) {
  return days.map((d) => {
    const key = d.toISOString().slice(0, 10);
    return { date: key, count: countsByDate.get(key) || 0 };
  });
}

// @route   GET /api/analytics/me
router.get('/me', protect, async (req, res, next) => {
  try {
    const userId = req.user._id;
    const since = new Date();
    since.setDate(since.getDate() - 13);
    since.setHours(0, 0, 0, 0);

    const myPosts = await Post.find({ author: userId });
    const myPostIds = myPosts.map((p) => p._id);

    const totalLikesReceived = myPosts.reduce((sum, p) => sum + p.likes.length, 0);
    const totalCommentsReceived = myPosts.reduce((sum, p) => sum + p.commentCount, 0);

    const postsByDayAgg = await Post.aggregate([
      { $match: { author: userId, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]);
    const postsByDayMap = new Map(postsByDayAgg.map((r) => [r._id, r.count]));

    const commentsByDayAgg = await Comment.aggregate([
      { $match: { post: { $in: myPostIds }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]);
    const commentsByDayMap = new Map(commentsByDayAgg.map((r) => [r._id, r.count]));

    const days = lastNDays(14);

    const topPosts = [...myPosts]
      .sort((a, b) => b.likes.length - a.likes.length)
      .slice(0, 5)
      .map((p) => ({
        _id: p._id,
        caption: p.caption,
        media: p.media,
        likeCount: p.likes.length,
        commentCount: p.commentCount,
        createdAt: p.createdAt,
      }));

    res.json({
      summary: {
        totalPosts: myPosts.length,
        totalLikesReceived,
        totalCommentsReceived,
        followerCount: req.user.followers.length,
        followingCount: req.user.following.length,
      },
      postsOverTime: fillSeries(days, postsByDayMap),
      commentsOverTime: fillSeries(days, commentsByDayMap),
      topPosts,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
