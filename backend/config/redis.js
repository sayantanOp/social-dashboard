const Redis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

// Redis requires a dedicated connection for subscribing (a connection in
// subscribe mode can't run other commands), so we keep three clients:
//   - client: general-purpose (caching unread counts, etc.)
//   - pub:    publishes notification events
//   - sub:    listens for notification events and relays them over Socket.IO
const client = new Redis(REDIS_URL, { lazyConnect: false });
const pub = new Redis(REDIS_URL, { lazyConnect: false });
const sub = new Redis(REDIS_URL, { lazyConnect: false });

[client, pub, sub].forEach((conn, i) => {
  const label = ['client', 'pub', 'sub'][i];
  conn.on('connect', () => console.log(`Redis (${label}) connected`));
  conn.on('error', (err) => console.error(`Redis (${label}) error: ${err.message}`));
});

const NOTIFICATIONS_CHANNEL = 'notifications';

module.exports = { client, pub, sub, NOTIFICATIONS_CHANNEL };
