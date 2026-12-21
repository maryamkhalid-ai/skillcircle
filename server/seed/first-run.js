// Runs on every Vercel build: adds the admin account and demo data only if the database has no users yet
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { User } = require('../models');

(async () => {
  if (!process.env.MONGO_URI && !process.env.MONGODB_URI) return console.log('First run: no database connected yet, skipping demo data.');
  await connectDB();
  const users = await User.countDocuments();
  await mongoose.disconnect();
  if (users) return console.log('First run: the database already has users, nothing changed.');
  if (process.env.ALLOW_DEMO_PASSWORDS !== 'true' && (!process.env.ADMIN_PASSWORD || !process.env.DEMO_PASSWORD)) return console.log('First run: set ADMIN_PASSWORD and DEMO_PASSWORD, then deploy again to add the demo data.');
  require('./seed');
})().catch((e) => { console.error('First run failed:', e.message); process.exit(1); });
