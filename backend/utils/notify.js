const Notification = require('../models/Notification');
const { pub, client, NOTIFICATIONS_CHANNEL } = require('../config/redis');

/**
 * Creates a notification and fans it out in real time.
 *
 * Why Redis here, not just a direct Socket.IO emit?
 *   Publishing to a Redis channel (instead of calling io.emit directly)
 *   means this works correctly even if you later run multiple backend
 *   instances behind a load balancer — whichever instance currently
 *   holds the recipient's socket connection picks up the message from
 *   Redis and delivers it, regardless of which instance created the
 *   notification. Redis also backs the unread-count cache so the badge
 *   endpoint doesn't have to hit MongoDB on every page load.
 */
async function sendNotification({ recipient, sender, type, post, text }) {
  if (String(recipient) === String(sender)) return null; // don't notify yourself

  const notification = await Notification.create({ recipient, sender, type, post, text });
  const populated = await notification.populate('sender', 'name username avatar');

  await client.incr(`notifications:unread:${recipient}`);

  await pub.publish(
    NOTIFICATIONS_CHANNEL,
    JSON.stringify({ recipient: String(recipient), notification: populated })
  );

  return populated;
}

module.exports = { sendNotification };
