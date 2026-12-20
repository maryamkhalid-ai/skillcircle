// Module 6: Session Scheduling & Notifications
const router = require('express').Router();
const { Group, StudySession, User } = require('../models');
const { requireLogin } = require('../middleware/auth');
const { notifyMany, wantsEmail } = require('../utils/notify');
const { sendMail } = require('../utils/mailer');
const { clean, validId, isId } = require('../utils/helpers');

router.use(requireLogin);

// Adds counts and "my answer" so the frontend can show them directly
function shape(s, userId) {
  const o = s.toObject ? s.toObject() : s;
  const mine = o.responses.find((r) => String(r.user._id || r.user) === String(userId));
  return {
    ...o,
    myResponse: mine ? mine.response : null,
    acceptedCount: o.responses.filter((r) => r.response === 'accepted').length,
    declinedCount: o.responses.filter((r) => r.response === 'declined').length,
  };
}
const populate = (q) => q.populate('group', 'name isSwap').populate('createdBy', 'name avatar').populate('responses.user', 'name avatar');

// All sessions of the groups I'm in. ?scope=upcoming|past
router.get('/', async (req, res) => {
  const groups = await Group.find({ 'members.user': req.user._id }, '_id');
  const upcoming = req.query.scope !== 'past';
  const list = await populate(StudySession.find({
    group: { $in: groups.map((g) => g._id) },
    status: upcoming ? 'scheduled' : { $ne: 'scheduled' },
  }).sort({ sessionAt: upcoming ? 1 : -1 }).limit(100));
  res.json(list.map((s) => shape(s, req.user._id)));
});

router.get('/group/:groupId', validId('groupId'), async (req, res) => {
  const g = await Group.findById(req.params.groupId);
  if (!g || (!g.roleOf(req.user._id) && req.user.role !== 'admin')) return res.status(403).json({ error: 'Members only.' });
  const list = await populate(StudySession.find({ group: g._id }).sort({ status: -1, sessionAt: -1 }));
  res.json(list.map((s) => shape(s, req.user._id)));
});

router.post('/', async (req, res) => {
  const groupId = String(req.body.groupId || '');
  const g = isId(groupId) ? await Group.findById(groupId) : null;
  if (!g || !g.roleOf(req.user._id)) return res.status(403).json({ error: 'Only group members can schedule sessions.' });
  const topic = clean(req.body.topic, 200);
  const at = new Date(req.body.sessionAt); // the browser sends an ISO date with its own timezone
  if (!topic || isNaN(at)) return res.status(400).json({ error: 'Topic, date and time are required.' });
  if (at < new Date()) return res.status(400).json({ error: 'The session must be in the future.' });

  const s = await StudySession.create({
    group: g._id, createdBy: req.user._id, topic, sessionAt: at,
    durationMin: Math.min(Math.max(Number(req.body.durationMin) || 60, 15), 480),
    location: clean(req.body.location, 255),
    remind: req.body.remind !== false,
    responses: g.members.map((m) => ({ user: m.user, response: String(m.user) === String(req.user._id) ? 'accepted' : 'pending' })),
  });
  const others = g.members.map((m) => m.user).filter((u) => String(u) !== String(req.user._id));
  await notifyMany(others, 'session', `${req.user.name} scheduled "${topic}". Will you join?`, '/sessions');
  const people = await User.find({ _id: { $in: others } }, 'name email');
  for (const p of people) {
    if (!(await wantsEmail(p._id))) continue;
    sendMail(p.email, `New study session: ${topic}`,
      `<p>Hi ${p.name}, ${req.user.name} scheduled <b>${topic}</b> on ${at.toLocaleString()}. Open SkillCircle to accept or decline.</p>`);
  }
  res.json({ _id: s._id });
});

router.post('/:id/respond', validId('id'), async (req, res) => {
  const response = req.body.response === 'declined' ? 'declined' : 'accepted';
  const s = await StudySession.findById(req.params.id);
  if (!s || s.status !== 'scheduled') return res.status(400).json({ error: 'This session is no longer open.' });
  const mine = s.responses.find((r) => String(r.user) === String(req.user._id));
  if (!mine) return res.status(403).json({ error: 'You were not invited to this session.' });
  mine.response = response;
  await s.save();
  if (String(s.createdBy) !== String(req.user._id))
    await notifyMany([s.createdBy], 'session', `${req.user.name} ${response} your session "${s.topic}".`, '/sessions');
  res.json({ ok: true });
});

async function setStatus(req, res, status) {
  const s = await StudySession.findById(req.params.id);
  if (!s) return res.status(404).json({ error: 'Session not found.' });
  const g = await Group.findById(s.group);
  if (String(s.createdBy) !== String(req.user._id) && g?.roleOf(req.user._id) !== 'creator')
    return res.status(403).json({ error: 'Only the organiser can do this.' });
  s.status = status;
  await s.save();
  const people = s.responses.filter((r) => r.response !== 'declined' && String(r.user) !== String(req.user._id)).map((r) => r.user);
  await notifyMany(people, 'session',
    status === 'completed' ? `"${s.topic}" is marked done. Rate your partners!` : `"${s.topic}" was cancelled.`, '/sessions');
  res.json({ ok: true });
}
router.post('/:id/complete', validId('id'), (req, res) => setStatus(req, res, 'completed'));
router.post('/:id/cancel', validId('id'), (req, res) => setStatus(req, res, 'cancelled'));

const icsFmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsEsc = (t) => String(t || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
const icsEvent = (s) => ['BEGIN:VEVENT', `UID:${s._id}@skillcircle`, `DTSTAMP:${icsFmt(new Date())}`, `DTSTART:${icsFmt(s.sessionAt)}`,
  `DTEND:${icsFmt(new Date(s.sessionAt.getTime() + s.durationMin * 60000))}`, `SUMMARY:${icsEsc(s.topic)} (${icsEsc(s.group?.name)})`, `LOCATION:${icsEsc(s.location)}`, 'END:VEVENT'];

// All my upcoming sessions in one .ics file ("Export all")
router.get('/ics/all', async (req, res) => {
  const groups = await Group.find({ 'members.user': req.user._id }, '_id');
  const list = await StudySession.find({ group: { $in: groups.map((g) => g._id) }, status: 'scheduled' }).populate('group', 'name');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SkillCircle//EN', ...list.flatMap(icsEvent), 'END:VCALENDAR'].join('\r\n');
  res.set('Content-Type', 'text/calendar').set('Content-Disposition', 'attachment; filename="skillcircle-sessions.ics"').send(ics);
});

// .ics file so the session can be added to any calendar app
router.get('/:id/ics', validId('id'), async (req, res) => {
  const s = await StudySession.findById(req.params.id).populate('group', 'name members');
  if (!s || !s.group.roleOf(req.user._id)) return res.status(404).send('Not found');
  const end = new Date(s.sessionAt.getTime() + s.durationMin * 60000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (t) => String(t || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SkillCircle//EN', 'BEGIN:VEVENT', `UID:${s._id}@skillcircle`,
    `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s.sessionAt)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(s.topic)} (${esc(s.group.name)})`, `LOCATION:${esc(s.location)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  res.set('Content-Type', 'text/calendar').set('Content-Disposition', `attachment; filename="session-${s._id}.ics"`).send(ics);
});

module.exports = router;
