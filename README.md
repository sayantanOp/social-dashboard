# Pulse — Social Media Dashboard (MERN + Socket.IO + Redis)

User profiles with media uploads, a following-based feed, likes/comments,
real-time direct messaging, a Redis-backed live notification system, and
a personal engagement analytics dashboard.

```
social-dashboard/
├── backend/     Express API, MongoDB models, Socket.IO, Redis notifications
└── frontend/    React (Vite) app — feed, profiles, messaging, analytics
```

## Features

- **Auth** — JWT register/login, bcrypt-hashed passwords
- **Profiles** — bio, avatar upload, follower/following counts
- **Posts** — caption + up to 4 images, following-based feed, likes, comments
- **Real-time messaging** — Socket.IO direct messages with typing indicator
- **Notifications** — likes, comments, follows, and new messages, delivered live over a Redis pub/sub channel (see below)
- **Analytics** — your own posting activity, comments received, and top posts over the last 14 days, charted with Recharts

## Fastest path: Docker (recommended)

This runs MongoDB, Redis, the backend, and the frontend together — no native installs needed beyond Docker itself.

**1. Install Docker Desktop** — https://www.docker.com/products/docker-desktop/. Open it and leave it running.

**2. Set up environment files**
```bash
cd backend && cp .env.example .env && cd ..
cd frontend && cp .env.example .env && cd ..
```
Open `backend/.env` and set `JWT_SECRET` to any long random string. Leave `MONGO_URI` and `REDIS_URL` as-is — Docker Compose overrides them automatically to point at the `mongo` and `redis` containers.

**3. Start everything** (from the project root, where `docker-compose.yml` lives)
```bash
docker compose up --build
```
First run takes a few minutes. Leave this terminal open.

**4. Seed demo data** (one-time, in a second terminal)
```bash
docker compose exec backend npm run seed
```
This creates 3 demo users who already follow each other and have posts, so the feed isn't empty. All seeded accounts use the password `password123` — check the seed script's console output for their emails.

**5. Open the app** — http://localhost:5174

| Command | What it does |
|---|---|
| `docker compose up --build` | Build and start everything (first run, or after Dockerfile changes) |
| `docker compose up` | Start everything (faster, no rebuild) |
| `docker compose down` | Stop and remove containers |
| `docker compose down -v` | Also wipes the MongoDB data volume |
| `docker compose logs backend` | View just the backend's logs |

## Alternative: native setup (no Docker)

You'll need three things running locally: MongoDB, Redis, and Node.js.

- **MongoDB**: a free [Atlas](https://www.mongodb.com/cloud/atlas/register) cluster, or a local install
- **Redis**: a local install ([redis.io/download](https://redis.io/download)), or a free cloud instance like [Upstash](https://upstash.com/) or [Redis Cloud](https://redis.io/cloud/) — copy the connection URL they give you into `REDIS_URL`
- **Node.js 18+**

```bash
cd backend
npm install
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, REDIS_URL
npm run seed
npm run dev
```

In a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5174.

## How the Redis notification system works

When something notification-worthy happens (a like, comment, follow, or
new message), `backend/utils/notify.js`:

1. Saves the notification in MongoDB (so the `/notifications` page has history)
2. Increments a Redis counter (`notifications:unread:<userId>`) so the navbar badge can be read instantly without a database query
3. Publishes the event to a Redis pub/sub channel

`backend/sockets/index.js` subscribes to that channel once per server
instance. When a message arrives, it relays it over Socket.IO to whichever
connected client belongs to that recipient.

This indirection (publish to Redis → relay over Socket.IO) is what lets
this scale to multiple backend instances behind a load balancer later: a
notification created on one instance still reaches a user whose socket
connection happens to be held by a different instance, because every
instance subscribes to the same Redis channel.

## API overview

| Method & Path | Description |
|---|---|
| `POST /api/auth/register` / `login` | Create account / sign in |
| `GET /api/users/:username` | Public profile + follow status |
| `PUT /api/users/me/profile` | Update name/bio/avatar (multipart) |
| `POST /api/users/:id/follow` | Toggle follow/unfollow |
| `GET /api/users/search?q=` | Search people |
| `POST /api/posts` | Create a post (multipart, up to 4 images) |
| `GET /api/posts/feed` | Following + own posts, paginated |
| `GET /api/posts/user/:userId` | A user's posts |
| `POST /api/posts/:id/like` | Toggle like |
| `GET/POST /api/posts/:id/comments` | List / add comments |
| `GET /api/messages/conversations` | List your conversations |
| `POST /api/messages/conversations/start` | Get-or-create a conversation with someone |
| `GET /api/messages/:conversationId` | Message history |
| `GET /api/notifications` | Recent notifications |
| `GET /api/notifications/unread-count` | Redis-cached unread badge count |
| `PUT /api/notifications/mark-read` | Mark all as read |
| `GET /api/analytics/me` | Engagement summary + 14-day charts + top posts |

**Socket.IO events** (connect with `auth: { token: <jwt> }`):
- emit `sendMessage` `{ recipientId, text }` → broadcasts `newMessage` to both participants
- emit `typing` `{ recipientId, conversationId }` → broadcasts `typing` to the recipient
- listen for `notification` → fired whenever you receive a like/comment/follow/message

## Notes & next steps

- Media is stored on local disk (`backend/public/uploads/`) — swap in S3/Cloudinary for production.
- There's no online/presence indicator in this demo; the `disconnect` handler in `sockets/index.js` is where you'd add one.
- For production: strong `JWT_SECRET`, restrict CORS to your real domain, and put uploads behind a CDN.
