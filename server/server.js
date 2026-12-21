// SkillCircle API server: Express + MongoDB + Socket.IO
require('dotenv').config({ quiet: true });
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const helmet = require('helmet');
const { Server } = require('socket.io');

const { connectDB, MONGO_URI } = require('./config/db');
const { setIO } = require('./utils/notify');
const { startReminderJob } = require('./utils/reminders');
const setupSocket = require('./socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
setIO(io);

const isProd = process.env.NODE_ENV === 'production';
const hasOnlineDb = /^mongodb\+srv:/.test(MONGO_URI);
if (isProd && !process.env.SESSION_SECRET && !hasOnlineDb) throw new Error('Set SESSION_SECRET to a long random text before running in production.');
// Without SESSION_SECRET, an online server derives one from its private database address
const sessionSecret = process.env.SESSION_SECRET || (hasOnlineDb ? crypto.createHmac('sha256', MONGO_URI).update('session').digest('hex') : 'dev-secret-change-me');
if (isProd) app.set('trust proxy', 1); // behind the proxy of Vercel or Render

app.use(helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], connectSrc: ["'self'", 'ws:', 'wss:'], imgSrc: ["'self'", 'data:'], styleSrc: ["'self'", "'unsafe-inline'"] } },
}));
app.use(express.json({ limit: '1mb' })); // 1 MB so a resized profile picture fits

// Login sessions are stored in MongoDB, so they survive a server restart
const sessionMiddleware = session({
  name: 'sc.sid',
  secret: sessionSecret,
  store: MongoStore.create({ mongoUrl: MONGO_URI, collectionName: 'login_sessions' }),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 7 * 24 * 60 * 60 * 1000 },
});
app.use(sessionMiddleware);

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/matches', require('./routes/matches'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/ratings', require('./routes/ratings'));
app.use('/api/swaps', require('./routes/swaps'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// After "npm run build", the React app is served from here too (one server for everything)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|socket\.io).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors)[0].message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

setupSocket(io, sessionMiddleware);

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    // On Vercel the platform opens the port itself and uses the exported server (see api/index.js)
    if (!process.env.VERCEL) server.listen(PORT, () => console.log(`SkillCircle API running at http://localhost:${PORT}`));
    startReminderJob();
  })
  .catch((e) => {
    console.error(`\nCannot connect to MongoDB (${e.message}).\nIs MongoDB running? Check MONGO_URI in server/.env\n`);
    process.exit(1);
  });

module.exports = server;
