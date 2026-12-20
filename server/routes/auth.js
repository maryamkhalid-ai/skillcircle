// Module 1: Authentication & Verification
const router = require('express').Router();
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const { User, Notification } = require('../models');
const { sendMail } = require('../utils/mailer');
const { notifyMany } = require('../utils/notify');
const { clean } = require('../utils/helpers');
const { PRESETS } = require('../utils/avatars');

const APP = () => process.env.CLIENT_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:5173');
const uniDomain = () => (process.env.UNI_EMAIL_DOMAIN || '').toLowerCase();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strong = (p) => p.length >= 8 && /\d/.test(p) && /[A-Za-z]/.test(p);

// 10 tries per 15 minutes per IP against password guessing
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' } });

const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, isVerified: u.isVerified, avatar: u.avatar || '', department: u.department, semester: u.semester });

// Tells the sign-up page which email domain counts as a university email
router.get('/config', (req, res) => res.json({ uniDomain: uniDomain() }));

router.post('/register', authLimiter, async (req, res) => {
  const name = clean(req.body.name, 100);
  const email = clean(req.body.email, 150).toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !emailRe.test(email)) return res.status(400).json({ error: 'Please enter a valid name and email.' });
  if (!strong(password)) return res.status(400).json({ error: 'Password must be at least 8 characters and contain letters and numbers.' });
  if (await User.exists({ email })) return res.status(409).json({ error: 'An account with this email already exists.' });

  const isUni = uniDomain() && (email.endsWith('@' + uniDomain()) || email.endsWith('.' + uniDomain()));
  const user = await User.create({
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    department: clean(req.body.department, 100) || undefined,
    semester: Number(req.body.semester) || undefined,
    avatar: PRESETS.includes(req.body.avatar) ? `preset:${req.body.avatar}` : '',
    verifyToken: isUni ? crypto.randomBytes(24).toString('hex') : undefined,
  });

  if (isUni) {
    const link = `${APP()}/api/auth/verify/${user.verifyToken}`;
    await sendMail(email, 'Verify your SkillCircle account', `<p>Hi ${name},</p><p>Click to verify your university email: <a href="${link}">${link}</a></p>`);
  } else {
    const admins = await User.find({ role: 'admin' }, '_id');
    await notifyMany(admins.map((a) => a._id), 'verify', `${name} signed up and is waiting for approval.`, '/admin');
  }

  req.session.userId = String(user._id);
  res.json({
    user: publicUser(user),
    message: isUni ? 'Account created. Check your university email for the verification link.' : 'Account created. An admin will approve your profile soon.',
  });
});

router.post('/login', authLimiter, async (req, res) => {
  const email = clean(req.body.email, 150).toLowerCase();
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash)))
    return res.status(401).json({ error: 'Wrong email or password.' });
  if (user.status === 'blocked') return res.status(403).json({ error: 'This account has been blocked by the admin.' });
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Could not start session.' });
    req.session.userId = String(user._id);
    res.json({ user: publicUser(user) });
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => { res.clearCookie('sc.sid'); res.json({ ok: true }); });
});

router.get('/me', async (req, res) => {
  if (!req.session.userId) return res.json({ user: null, unread: 0 });
  const user = await User.findById(req.session.userId);
  if (!user || user.status === 'blocked') return res.json({ user: null, unread: 0 });
  const unread = await Notification.countDocuments({ user: user._id, isRead: false });
  res.json({ user: publicUser(user), unread });
});

router.get('/verify/:token', async (req, res) => {
  const u = await User.findOneAndUpdate({ verifyToken: String(req.params.token) }, { isVerified: true, $unset: { verifyToken: 1 } });
  res.redirect(`${APP()}/login?verified=${u ? 1 : 0}`);
});

router.post('/resend-verification', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Please log in first.' });
  const u = await User.findById(req.session.userId).select('+verifyToken');
  if (u.isVerified) return res.json({ message: 'You are already verified.' });
  if (!u.verifyToken) return res.json({ message: 'Your profile is waiting for admin approval.' });
  const link = `${APP()}/api/auth/verify/${u.verifyToken}`;
  await sendMail(u.email, 'Verify your SkillCircle account', `<p>Hi ${u.name},</p><p>Verify here: <a href="${link}">${link}</a></p>`);
  res.json({ message: 'Verification email sent again.' });
});

router.post('/forgot', authLimiter, async (req, res) => {
  const user = await User.findOne({ email: clean(req.body.email, 150).toLowerCase() });
  if (user) {
    user.resetToken = crypto.randomBytes(24).toString('hex');
    user.resetExpires = new Date(Date.now() + 60 * 60000);
    await user.save();
    const link = `${APP()}/reset?token=${user.resetToken}`;
    await sendMail(user.email, 'Reset your SkillCircle password', `<p>Hi ${user.name},</p><p>Reset your password (valid for 1 hour): <a href="${link}">${link}</a></p>`);
  }
  // Same answer either way, so nobody can find out which emails are registered
  res.json({ message: 'If that email is registered, a reset link has been sent.' });
});

router.post('/reset', authLimiter, async (req, res) => {
  const password = String(req.body.password || '');
  if (!strong(password)) return res.status(400).json({ error: 'Password must be at least 8 characters and contain letters and numbers.' });
  const user = await User.findOne({ resetToken: clean(req.body.token, 64), resetExpires: { $gt: new Date() } });
  if (!user) return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetToken = undefined; user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password changed. You can log in now.' });
});

module.exports = router;
