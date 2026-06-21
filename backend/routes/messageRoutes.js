const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/messages/conversations
router.get('/conversations', protect, async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('participants', 'name username avatar')
      .populate('lastMessage.sender', 'name username');

    const shaped = conversations.map((c) => ({
      _id: c._id,
      otherUser: c.participants.find((p) => String(p._id) !== String(req.user._id)),
      lastMessage: c.lastMessage,
      updatedAt: c.updatedAt,
    }));

    res.json(shaped);
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/messages/conversations/start
// @desc    Get-or-create a conversation with another user (so the UI has
//          an id to open even before the first message is sent)
router.post('/conversations/start', protect, async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId], $size: 2 },
    });
    if (!conversation) {
      conversation = await Conversation.create({ participants: [req.user._id, recipientId] });
    }
    res.json({ conversationId: conversation._id });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/messages/:conversationId
router.get('/:conversationId', protect, async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation || !conversation.participants.some((p) => String(p) === String(req.user._id))) {
      return res.status(403).json({ message: 'Not authorized to view this conversation' });
    }

    const messages = await Message.find({ conversation: req.params.conversationId })
      .sort({ createdAt: 1 })
      .populate('sender', 'name username avatar');

    res.json(messages);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
