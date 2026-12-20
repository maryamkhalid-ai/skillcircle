// Module 4: Smart Matching
// Compares my courses, skills and free time with every other active student and gives a 0-100 score with reasons.
const router = require('express').Router();
const { User, Note } = require('../models');
const { requireLogin } = require('../middleware/auth');
const { ratingSummary, pointsFor, profileStats, POINTS } = require('../utils/stats');

router.use(requireLogin);

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const lower = (arr) => new Set(arr.map((x) => x.toLowerCase()));

// Minutes per week two people are both free, and on which days
function overlap(a, b) {
  let total = 0; const days = new Set();
  for (const x of a) for (const y of b) {
    if (x.day !== y.day) continue;
    const m = Math.min(mins(x.end), mins(y.end)) - Math.max(mins(x.start), mins(y.start));
    if (m > 0) { total += m; days.add(x.day); }
  }
  return { minutes: total, days: [...days].sort((p, q) => DAYS.indexOf(p) - DAYS.indexOf(q)) };
}

router.get('/', async (req, res) => {
  const me = await User.findById(req.user._id).lean();
  const others = (await User.find({ _id: { $ne: me._id, $nin: me.blocked || [] }, role: 'student', status: 'active' },
    'name avatar department semester isVerified courses skills availability blocked').lean())
    .filter((p) => !(p.blocked || []).some((b) => String(b) === String(me._id))); // they blocked me

  const myCourses = lower(me.courses);
  const myWants = lower(me.skills.filter((s) => s.type === 'want').map((s) => s.name));
  const myOffers = lower(me.skills.filter((s) => s.type === 'offer').map((s) => s.name));
  const ratings = await ratingSummary(others.map((o) => o._id));
  const study = [], swap = [];

  for (const p of others) {
    const shared = p.courses.filter((c) => myCourses.has(c.toLowerCase()));
    const theyTeach = p.skills.filter((s) => s.type === 'offer' && myWants.has(s.name.toLowerCase())).map((s) => s.name);
    const iTeach = p.skills.filter((s) => s.type === 'want' && myOffers.has(s.name.toLowerCase())).map((s) => s.name);
    const time = overlap(me.availability, p.availability);
    const timeFrac = Math.min(time.minutes, 240) / 240; // 4 shared hours a week = full marks
    const timeReason = time.minutes ? `Free together ${Math.round(time.minutes / 6) / 10} h/week (${time.days.join(', ')})` : null;
    const trust = p.isVerified ? 0 : -10; // prefer verified students
    const base = {
      _id: p._id, name: p.name, avatar: p.avatar, department: p.department, semester: p.semester, isVerified: p.isVerified,
      ...(ratings[String(p._id)] || { avgRating: null, ratingCount: 0 }),
    };

    if (shared.length) {
      const score = Math.round(Math.min(shared.length, 3) / 3 * 60 + timeFrac * 40 + trust);
      study.push({ ...base, kind: 'study', shared, freeDays: time.days, score: Math.max(score, 1), reasons: [`Same course${shared.length > 1 ? 's' : ''}: ${shared.join(', ')}`, timeReason].filter(Boolean) });
    }
    if (theyTeach.length || iTeach.length) {
      const reasons = [];
      if (theyTeach.length && iTeach.length) reasons.push('Perfect two-way swap');
      if (theyTeach.length) reasons.push(`Can teach you: ${theyTeach.join(', ')}`);
      if (iTeach.length) reasons.push(`Wants to learn from you: ${iTeach.join(', ')}`);
      if (timeReason) reasons.push(timeReason);
      const score = Math.round((theyTeach.length ? 45 : 0) + (iTeach.length ? 35 : 0) + timeFrac * 20 + trust);
      swap.push({ ...base, kind: 'swap', freeDays: time.days, score: Math.max(score, 1), reasons, theyTeach, iTeach, theirOffers: p.skills.filter((s) => s.type === 'offer').map((s) => s.name) });
    }
  }
  study.sort((a, b) => b.score - a.score);
  swap.sort((a, b) => b.score - a.score);
  res.json({ study: study.slice(0, 30), swap: swap.slice(0, 30) });
});

// Leaderboard: points (20 per session taught, 10 per session joined, 5 per review written). ?period=month|all
router.get('/leaderboard', async (req, res) => {
  const since = req.query.period === 'all' ? null : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const pts = await pointsFor(null, since);
  const students = await User.find({ role: 'student', status: 'active' }, 'name avatar department').lean();
  const notes = await Note.aggregate([{ $group: { _id: '$author', n: { $sum: 1 } } }]);
  const notesBy = Object.fromEntries(notes.map((n) => [String(n._id), n.n]));
  const ratings = await ratingSummary(students.map((u) => u._id));
  const rows = students.map((u) => ({
    _id: u._id, name: u.name, avatar: u.avatar, department: u.department,
    ...(pts[String(u._id)] || { taught: 0, joined: 0, reviews: 0, points: 0 }),
    notes: notesBy[String(u._id)] || 0, ...(ratings[String(u._id)] || { avgRating: null, ratingCount: 0 }),
  })).sort((a, b) => b.points - a.points || (b.avgRating || 0) - (a.avgRating || 0) || a.name.localeCompare(b.name));
  const me = req.user.role === 'student' ? await profileStats(req.user) : null;
  res.json({ rows: rows.slice(0, 20), myRank: rows.findIndex((r) => String(r._id) === String(req.user._id)) + 1, badges: me?.badges || [], points: POINTS });
});

module.exports = router;
