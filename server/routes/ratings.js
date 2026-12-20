// Module 7: Ratings & Reviews
const router = require('express').Router();
const { StudySession, Rating } = require('../models');
const { requireLogin } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const { clean, isId } = require('../utils/helpers');

router.use(requireLogin);

const attended = (s, userId) => s.responses.some((r) => String(r.user._id || r.user) === String(userId) && r.response === 'accepted');

// People I attended a completed session with and have not rated yet
router.get('/pending', async (req, res) => {
  const sessions = await StudySession.find({
    status: 'completed', responses: { $elemMatch: { user: req.user._id, response: 'accepted' } },
  }).sort({ sessionAt: -1 }).limit(30).populate('group', 'name').populate('responses.user', 'name avatar');
  const done = await Rating.find({ rater: req.user._id, session: { $in: sessions.map((s) => s._id) } }, 'session ratee').lean();
  const key = (s, u) => `${s}:${u}`;
  const rated = new Set(done.map((r) => key(r.session, r.ratee)));
  const out = [];
  for (const s of sessions) {
    for (const r of s.responses) {
      if (r.response !== 'accepted' || String(r.user._id) === String(req.user._id) || rated.has(key(s._id, r.user._id))) continue;
      out.push({ sessionId: s._id, topic: s.topic, sessionAt: s.sessionAt, durationMin: s.durationMin, groupName: s.group?.name, ratee: r.user });
    }
  }
  res.json(out);
});

router.post('/', async (req, res) => {
  const { sessionId, rateeId } = req.body;
  const stars = Number(req.body.stars);
  if (!isId(sessionId) || !isId(rateeId)) return res.status(400).json({ error: 'Invalid rating.' });
  if (!(stars >= 1 && stars <= 5)) return res.status(400).json({ error: 'Stars must be between 1 and 5.' });
  if (String(rateeId) === String(req.user._id)) return res.status(400).json({ error: 'You cannot rate yourself.' });
  const s = await StudySession.findById(sessionId);
  if (!s || s.status !== 'completed' || !attended(s, req.user._id) || !attended(s, rateeId))
    return res.status(403).json({ error: 'You can only rate people from a completed session you both attended.' });
  try {
    const TAGS = ['Explains clearly', 'Patient', 'On time', 'Good material'];
    const tags = Array.isArray(req.body.tags) ? req.body.tags.filter((t) => TAGS.includes(t)) : [];
    await Rating.create({ session: s._id, rater: req.user._id, ratee: rateeId, stars, tags, review: clean(req.body.review, 500) });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'You already rated this person for this session.' });
    throw e;
  }
  await notify(rateeId, 'rating', `${req.user.name} gave you ${stars} star${stars > 1 ? 's' : ''} for "${s.topic}".`, `/profile/${rateeId}`);
  res.json({ ok: true });
});

module.exports = router;
