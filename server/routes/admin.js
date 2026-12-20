// Module 8: Admin Dashboard & Reports
const router = require('express').Router();
const { User, Group, Message, StudySession, SwapRequest, Report, Rating, Note, Notification } = require('../models');
const { requireLogin, requireAdmin } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const { escapeRegex, validId } = require('../utils/helpers');
const { ratingSummary } = require('../utils/stats');

router.use(requireLogin, requireAdmin);

router.get('/stats', async (req, res) => {
  const monthAgo = new Date(Date.now() - 30 * 864e5);
  const twoWeeks = new Date(); twoWeeks.setHours(0, 0, 0, 0); twoWeeks.setDate(twoWeeks.getDate() - 13);
  const [totalUsers, verifiedUsers, pendingVerification, activeGroupIds, totalGroups, sessionsDone, sessionsUpcoming, swapsAccepted, openReports, avg, signups, topSkills] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'student', isVerified: true }),
    User.countDocuments({ role: 'student', isVerified: false, status: 'active' }),
    Message.distinct('group', { createdAt: { $gt: monthAgo } }),
    Group.countDocuments(),
    StudySession.countDocuments({ status: 'completed' }),
    StudySession.countDocuments({ status: 'scheduled' }),
    SwapRequest.countDocuments({ status: 'accepted' }),
    Report.countDocuments({ status: 'open' }),
    Rating.aggregate([{ $group: { _id: null, a: { $avg: '$stars' } } }]),
    User.aggregate([
      { $match: { createdAt: { $gte: twoWeeks } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: req.query.tz || 'UTC' } }, n: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $unwind: '$skills' },
      { $group: { _id: '$skills.name', offered: { $sum: { $cond: [{ $eq: ['$skills.type', 'offer'] }, 1, 0] } }, wanted: { $sum: { $cond: [{ $eq: ['$skills.type', 'want'] }, 1, 0] } }, total: { $sum: 1 } } },
      { $sort: { total: -1 } }, { $limit: 8 },
    ]),
  ]);
  res.json({
    totalUsers, verifiedUsers, pendingVerification, activeGroups: activeGroupIds.length, totalGroups, sessionsDone, sessionsUpcoming,
    swapsAccepted, openReports, avgRating: avg[0] ? Math.round(avg[0].a * 100) / 100 : null,
    signups: signups.map((s) => ({ day: s._id, n: s.n })), topSkills: topSkills.map((s) => ({ name: s._id, offered: s.offered, wanted: s.wanted })),
  });
});

router.get('/users', async (req, res) => {
  const filter = {};
  if (req.query.q) { const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 100)), 'i'); filter.$or = [{ name: rx }, { email: rx }]; }
  if (req.query.filter === 'pending') Object.assign(filter, { isVerified: false, role: 'student' });
  if (req.query.filter === 'blocked') filter.status = 'blocked';
  if (req.query.filter === 'students') filter.role = 'student';
  const users = await User.find(filter, 'name email avatar role department semester isVerified status warnings createdAt').sort({ createdAt: -1 }).limit(200).lean();
  const counts = await Report.aggregate([{ $group: { _id: '$reported', n: { $sum: 1 } } }]);
  const byUser = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  const ratings = await ratingSummary(users.map((u) => u._id));
  res.json(users.map((u) => ({ ...u, reportCount: byUser[String(u._id)] || 0, ...(ratings[String(u._id)] || { avgRating: null, ratingCount: 0 }) })));
});

// Send a warning to a reported user (shows in their bell)
router.post('/users/:id/warn', validId('id'), async (req, res) => {
  await User.updateOne({ _id: req.params.id, role: 'student' }, { $inc: { warnings: 1 } });
  await notify(req.params.id, 'report', 'Warning from the admin: someone reported your behaviour. Please follow the community rules or your account may be suspended.', '/dashboard');
  res.json({ ok: true });
});

// Download all users as a CSV file (opens in Excel)
router.get('/export', async (req, res) => {
  const users = await User.find({}, 'name email role department semester isVerified status createdAt').sort({ createdAt: 1 }).lean();
  const ratings = await ratingSummary(users.map((u) => u._id));
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Name', 'Email', 'Role', 'Department', 'Semester', 'Verified', 'Status', 'Rating', 'Joined'].join(',')];
  for (const u of users) {
    const r = ratings[String(u._id)];
    lines.push([u.name, u.email, u.role, u.department, u.semester, u.isVerified ? 'yes' : 'no', u.status, r ? r.avgRating : '', u.createdAt.toISOString().slice(0, 10)].map(q).join(','));
  }
  res.set('Content-Type', 'text/csv').set('Content-Disposition', 'attachment; filename="skillcircle-users.csv"').send(lines.join('\r\n'));
});

router.post('/users/:id/verify', validId('id'), async (req, res) => {
  await User.updateOne({ _id: req.params.id }, { isVerified: true, $unset: { verifyToken: 1 } });
  await notify(req.params.id, 'verify', 'Your profile has been verified by the admin. Welcome to SkillCircle!', '/dashboard');
  res.json({ ok: true });
});

router.post('/users/:id/status', validId('id'), async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: 'You cannot block yourself.' });
  await User.updateOne({ _id: req.params.id, role: { $ne: 'admin' } }, { status: req.body.status === 'blocked' ? 'blocked' : 'active' });
  res.json({ ok: true });
});

// Deleting a user also removes what belongs to them (MongoDB has no ON DELETE CASCADE)
router.delete('/users/:id', validId('id'), async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, role: { $ne: 'admin' } });
  if (!u) return res.status(404).json({ error: 'User not found.' });
  const owned = await Group.find({ creator: u._id }, '_id');
  const ownedIds = owned.map((g) => g._id);
  await Promise.all([
    Message.deleteMany({ $or: [{ user: u._id }, { group: { $in: ownedIds } }] }),
    Note.deleteMany({ $or: [{ author: u._id }, { group: { $in: ownedIds } }] }),
    StudySession.deleteMany({ $or: [{ createdBy: u._id }, { group: { $in: ownedIds } }] }),
    StudySession.updateMany({}, { $pull: { responses: { user: u._id } } }),
    Group.deleteMany({ _id: { $in: ownedIds } }),
    Group.updateMany({}, { $pull: { members: { user: u._id } } }),
    Rating.deleteMany({ $or: [{ rater: u._id }, { ratee: u._id }] }),
    Report.deleteMany({ $or: [{ reporter: u._id }, { reported: u._id }] }),
    SwapRequest.deleteMany({ $or: [{ fromUser: u._id }, { toUser: u._id }] }),
    Notification.deleteMany({ user: u._id }),
  ]);
  await u.deleteOne();
  res.json({ ok: true });
});

router.get('/reports', async (req, res) => {
  const reports = await Report.find().sort({ createdAt: -1 }).limit(200).populate('reporter', 'name avatar').populate('reported', 'name avatar email status').lean();
  reports.sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1));
  res.json(reports);
});

router.post('/reports/:id', validId('id'), async (req, res) => {
  const status = ['resolved', 'dismissed', 'open'].includes(req.body.status) ? req.body.status : 'resolved';
  await Report.updateOne({ _id: req.params.id }, { status });
  res.json({ ok: true });
});

router.get('/groups', async (req, res) => {
  const groups = await Group.find().sort({ createdAt: -1 }).limit(200).populate('creator', 'name avatar').lean();
  const counts = await Message.aggregate([{ $group: { _id: '$group', n: { $sum: 1 } } }]);
  const byGroup = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(groups.map((g) => ({ ...g, memberCount: g.members.length, messageCount: byGroup[String(g._id)] || 0, members: undefined })));
});

module.exports = router;
