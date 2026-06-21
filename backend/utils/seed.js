/**
 * Run with: npm run seed
 * Creates a few demo users (already following each other) and posts so
 * the feed, profiles, and analytics dashboard have something to show.
 * All seeded users share the password: password123
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Post = require('../models/Post');

const demoUsers = [
  { name: 'Maya Chen', username: 'mayachen', email: 'maya' + '@example.com', bio: 'Designing things, mostly.' },
  { name: 'Theo Park', username: 'theopark', email: 'theo' + '@example.com', bio: 'Coffee, code, repeat.' },
  { name: 'Riya Sharma', username: 'riyasharma', email: 'riya' + '@example.com', bio: 'Outdoors > indoors.' },
];

const run = async () => {
  await connectDB();

  await Post.deleteMany({});
  await User.deleteMany({ email: { $in: demoUsers.map((u) => u.email) } });

  const created = [];
  for (const u of demoUsers) {
    const user = await User.create({ ...u, password: 'password123' });
    created.push(user);
  }

  // Make everyone follow everyone else, for a populated feed out of the box
  for (const user of created) {
    user.following = created.filter((u) => u.id !== user.id).map((u) => u._id);
    user.followers = created.filter((u) => u.id !== user.id).map((u) => u._id);
    await user.save();
  }

  const captions = [
    'First post! Excited to be here.',
    'Working on something new today.',
    'Coffee break thoughts ☕',
    'Weekend project update.',
    'Could not resist sharing this.',
  ];

  for (const user of created) {
    for (let i = 0; i < 3; i++) {
      await Post.create({
        author: user._id,
        caption: captions[Math.floor(Math.random() * captions.length)],
        media: [],
        likes: created.filter(() => Math.random() > 0.4).map((u) => u._id),
      });
    }
  }

  console.log(`Seeded ${created.length} demo users and their posts.`);
  console.log('Login with any of these (password: password123):');
  created.forEach((u) => console.log(`  - ${u.email}`));

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
