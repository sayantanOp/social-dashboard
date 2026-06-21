const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { verifyToken } = require('../middleware/auth');
const { sub, NOTIFICATIONS_CHANNEL } = require('../config/redis');
const { sendNotification } = require('../utils/notify');

function userRoom(userId) {
  return `user:${userId}`;
}

function initSockets(io) {
  // Every connecting client must present a JWT (the same one used for the
  // REST API) as socket.handshake.auth.token.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(userRoom(socket.userId));

    // --- Real-time direct messaging ---
    socket.on('sendMessage', async ({ recipientId, text }, callback) => {
      try {
        if (!text || !text.trim()) return;

        let conversation = await Conversation.findOne({
          participants: { $all: [socket.userId, recipientId], $size: 2 },
        });
        if (!conversation) {
          conversation = await Conversation.create({ participants: [socket.userId, recipientId] });
        }

        const message = await Message.create({
          conversation: conversation._id,
          sender: socket.userId,
          text: text.trim(),
          readBy: [socket.userId],
        });

        conversation.lastMessage = { text: text.trim(), sender: socket.userId, createdAt: message.createdAt };
        await conversation.save();

        const populated = await message.populate('sender', 'name username avatar');

        io.to(userRoom(recipientId)).to(userRoom(socket.userId)).emit('newMessage', {
          conversationId: conversation._id,
          message: populated,
        });

        await sendNotification({
          recipient: recipientId,
          sender: socket.userId,
          type: 'message',
          text: text.trim().slice(0, 80),
        });

        if (callback) callback({ ok: true, conversationId: conversation._id });
      } catch (err) {
        console.error('sendMessage error:', err.message);
        if (callback) callback({ ok: false, error: err.message });
      }
    });

    socket.on('typing', ({ recipientId, conversationId }) => {
      io.to(userRoom(recipientId)).emit('typing', { conversationId, userId: socket.userId });
    });

    socket.on('disconnect', () => {
      // No presence/online-status tracking in this demo, but this is
      // where you'd clean that up if you added it.
    });
  });

  // One subscriber per server instance relays Redis-published notification
  // events to whichever connected socket(s) belong to the recipient.
  sub.subscribe(NOTIFICATIONS_CHANNEL);
  sub.on('message', (channel, message) => {
    if (channel !== NOTIFICATIONS_CHANNEL) return;
    try {
      const { recipient, notification } = JSON.parse(message);
      io.to(userRoom(recipient)).emit('notification', notification);
    } catch (err) {
      console.error('Failed to relay notification:', err.message);
    }
  });
}

module.exports = { initSockets, userRoom };
