// Module 2: User Profile & Skills (+ report a user)
const router = require('express').Router();
const { User, Rating, Report, Group, StudySession } = require('../models');
const { requireLogin } = require('../middleware/auth');
const { notifyMany } = require('../utils/notify');
const { clean, validId } = require('../utils/helpers');
const { profileStats } = require('../utils/stats');
const { escapeRegex } = require('../utils/helpers');
const { PRESETS } = require('../utils/avatars');


// The uploaded profile picture (stored in MongoDB). Public inside the app, so <img> tags can load it.
router.get('/:id/photo', requireLogin, validId('id'), async (req, res) => {
  const u = await User.findById(req.params.id).select('+photo avatar').lean();
  if (!u?.photo?.data) return res.status(404).end();
  res.set('Content-Type', u.photo.contentType || 'image/jpeg');
  res.set('Cache-Control', 'private, max-age=604800'); // the URL changes (?v=) whenever the photo changes
  res.send(Buffer.from(u.photo.data.buffer || u.photo.data));
});

router.use(requireLogin);

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LEVELS = ['beginner', 'intermediate', 'expert'];

async function loadProfile(id, showEmail) {
  const user = await User.findById(id).lean();
  if (!user) return null;
  const stats = await profileStats(user);
  const reviews = await Rating.find({ ratee: id }).sort({ createdAt: -1 }).limit(20)
    .populate('rater', 'name avatar').populate({ path: 'session', select: 'topic group', populate: { path: 'group', select: 'isSwap' } }).lean();
  user.availability.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start.localeCompare(b.start));
  if (!showEmail) { delete user.email; delete user.notifyPrefs; delete user.blocked; }
  return { ...user, ...stats, reviews };
}

router.get('/me', async (req, res) => res.json(await loadProfile(req.user._id, true)));

// Autocomplete lists: every skill and course name used on the site
router.get('/lookups', async (req, res) => {
  const [skills, courses, groupCourses] = await Promise.all([User.distinct('skills.name'), User.distinct('courses'), Group.distinct('course')]);
  res.json({ skills: skills.sort(), courses: [...new Set([...courses, ...groupCourses].filter(Boolean))].sort() });
});

// Dashboard "Your circle is learning": people who share a group or swap room with me
router.get('/me/circle', async (req, res) => {
  const groups = await Group.find({ 'members.user': req.user._id }, 'members').lean();
  const ids = [...new Set(groups.flatMap((g) => g.members.map((m) => String(m.user))))].filter((x) => x !== String(req.user._id)).slice(0, 12);
  const people = await User.find({ _id: { $in: ids }, status: 'active' }, 'name avatar skills lastSeen').lean();
  const done = await StudySession.aggregate([
    { $match: { status: 'completed' } }, { $unwind: '$responses' },
    { $match: { 'responses.response': 'accepted', 'responses.user': { $in: people.map((p) => p._id) } } },
    { $group: { _id: '$responses.user', n: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(done.map((d) => [String(d._id), d.n]));
  res.json(people.map((p) => ({
    _id: p._id, name: p.name, avatar: p.avatar, lastSeen: p.lastSeen,
    learning: p.skills.find((s) => s.type === 'want')?.name || null,
    teaching: p.skills.find((s) => s.type === 'offer')?.name || null,
    sessionsDone: by[String(p._id)] || 0,
  })).sort((a, b) => b.sessionsDone - a.sessionsDone));
});

// Header search: people (name, skill, course) and groups
router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 60);
  if (!q) return res.json({ people: [], groups: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const [people, groups] = await Promise.all([
    User.find({ role: 'student', status: 'active', _id: { $ne: req.user._id }, $or: [{ name: rx }, { 'skills.name': rx }, { courses: rx }, { department: rx }] },
      'name avatar department semester isVerified skills courses').limit(20).lean(),
    Group.find({ isSwap: false, $or: [{ name: rx }, { course: rx }, { topic: rx }, { description: rx }] }, 'name course topic members maxMembers').limit(20).lean(),
  ]);
  res.json({ people, groups: groups.map((g) => ({ ...g, memberCount: g.members.length, members: undefined })) });
});

router.get('/:id', validId('id'), async (req, res) => {
  const p = await loadProfile(req.params.id, String(req.params.id) === String(req.user._id) || req.user.role === 'admin');
  if (!p) return res.status(404).json({ error: 'User not found.' });
  res.json(p);
});

router.put('/me', async (req, res) => {
  const name = clean(req.body.name, 100);
  if (!name) return res.status(400).json({ error: 'Name is required.' });
  const sem = Number(req.body.semester);
  await User.updateOne({ _id: req.user._id }, {
    name, department: clean(req.body.department, 100), bio: clean(req.body.bio, 500),
    semester: sem >= 1 && sem <= 8 ? sem : null,
  });
  res.json({ ok: true });
});

// ----- Avatar: pick a preset, upload a photo, or go back to initials -----
router.put('/me/avatar', async (req, res) => {
  if (req.body.preset !== undefined) {
    const key = String(req.body.preset);
    if (key && !PRESETS.includes(key)) return res.status(400).json({ error: 'Unknown avatar.' });
    await User.updateOne({ _id: req.user._id }, { avatar: key ? `preset:${key}` : '', $unset: { photo: 1 } });
    return res.json({ avatar: key ? `preset:${key}` : '' });
  }
  // photo = "data:image/jpeg;base64,...." (the browser already cropped it to a small square)
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.photo || ''));
  if (!m) return res.status(400).json({ error: 'Please choose a JPG, PNG or WebP image.' });
  const data = Buffer.from(m[2], 'base64');
  if (data.length > 400 * 1024) return res.status(400).json({ error: 'That picture is too large (max 400 KB after resizing).' });
  const avatar = `photo:${Date.now()}`;
  await User.updateOne({ _id: req.user._id }, { avatar, photo: { data, contentType: m[1] } });
  res.json({ avatar });
});

// ----- Notification settings -----
router.put('/me/prefs', async (req, res) => {
  const set = {};
  for (const k of ['swap', 'session', 'group', 'rating', 'email']) if (typeof req.body[k] === 'boolean') set[`notifyPrefs.${k}`] = req.body[k];
  await User.updateOne({ _id: req.user._id }, { $set: set });
  res.json({ ok: true });
});

// ----- Block / unblock (blocked people are hidden from matches and cannot send you swap requests) -----
router.post('/:id/block', validId('id'), async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: 'You cannot block yourself.' });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { blocked: req.params.id } });
  res.json({ ok: true });
});
router.delete('/:id/block', validId('id'), async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { blocked: req.params.id } });
  res.json({ ok: true });
});

// ----- Skills -----
router.post('/me/skills', async (req, res) => {
  const name = clean(req.body.name, 80);
  const type = req.body.type === 'want' ? 'want' : 'offer';
  const level = LEVELS.includes(req.body.level) ? req.body.level : 'intermediate';
  if (!name) return res.status(400).json({ error: 'Skill name is required.' });
  const user = await User.findById(req.user._id);
  const existing = user.skills.find((s) => s.type === type && s.name.toLowerCase() === name.toLowerCase());
  if (existing) existing.level = level; else user.skills.push({ name, type, level });
  await user.save();
  res.json({ ok: true });
});

router.put('/me/skills/:skillId', validId('skillId'), async (req, res) => {
  const level = LEVELS.includes(req.body.level) ? req.body.level : 'intermediate';
  await User.updateOne({ _id: req.user._id, 'skills._id': req.params.skillId }, { $set: { 'skills.$.level': level } });
  res.json({ ok: true });
});

router.delete('/me/skills/:skillId', validId('skillId'), async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { skills: { _id: req.params.skillId } } });
  res.json({ ok: true });
});

// ----- Courses -----
router.post('/me/courses', async (req, res) => {
  const name = clean(req.body.name, 120);
  if (!name) return res.status(400).json({ error: 'Course name is required.' });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { courses: name } });
  res.json({ ok: true });
});

router.delete('/me/courses', async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { courses: String(req.query.name || '') } });
  res.json({ ok: true });
});

// ----- Free time -----
router.post('/me/availability', async (req, res) => {
  const { day, start, end } = req.body;
  const t = /^\d{2}:\d{2}$/;
  if (!DAYS.includes(day) || !t.test(start) || !t.test(end) || start >= end)
    return res.status(400).json({ error: 'Pick a day and a start time that is before the end time.' });
  await User.updateOne({ _id: req.user._id }, { $push: { availability: { day, start, end } } });
  res.json({ ok: true });
});

// The free-time grid: turn one 3-hour block on or off. Off also removes any slot that overlaps it.
router.post('/me/availability/toggle', async (req, res) => {
  const { day, start, end } = req.body;
  const t = /^\d{2}:\d{2}$/;
  if (!DAYS.includes(day) || !t.test(start) || !t.test(end) || start >= end) return res.status(400).json({ error: 'Invalid time block.' });
  const user = await User.findById(req.user._id);
  const overlapping = user.availability.filter((a) => a.day === day && a.start < end && a.end > start);
  if (overlapping.length) user.availability = user.availability.filter((a) => !overlapping.includes(a));
  else user.availability.push({ day, start, end });
  await user.save();
  res.json({ on: !overlapping.length });
});

router.delete('/me/availability/:slotId', validId('slotId'), async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { availability: { _id: req.params.slotId } } });
  res.json({ ok: true });
});

// ----- Report a user -----
const REPORT_CATEGORIES = ['Fake profile or fake skills', 'No-show for sessions', 'Rude or harassing messages', 'Spam or something else'];
router.post('/:id/report', validId('id'), async (req, res) => {
  const category = REPORT_CATEGORIES.includes(req.body.category) ? req.body.category : '';
  const details = clean(req.body.reason, 500);
  const reason = [category, details].filter(Boolean).join(': ');
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: 'You cannot report yourself.' });
  if (!reason) return res.status(400).json({ error: 'Please pick a reason.' });
  await Report.create({ reporter: req.user._id, reported: req.params.id, category, reason: reason.slice(0, 500) });
  if (req.body.block) await User.updateOne({ _id: req.user._id }, { $addToSet: { blocked: req.params.id } });
  const admins = await User.find({ role: 'admin' }, '_id');
  await notifyMany(admins.map((a) => a._id), 'report', `${req.user.name} reported a user.`, '/admin');
  res.json({ message: 'Thanks. The admin will review this report.' });
});

module.exports = router;
