// Module 3: Study Group Management  +  Module 5: chat history and shared notes
const router = require('express').Router();
const { Group, Message, Note, StudySession } = require('../models');
const { requireLogin, requireVerified } = require('../middleware/auth');
const { notify, notifyMany, getIO } = require('../utils/notify');
const { clean, escapeRegex, validId, isId } = require('../utils/helpers');

router.use(requireLogin);
router.param('id', (req, res, next, id) => validId('id')(req, res, next));

const toMax = (v) => Math.min(Math.max(Number(v) || 10, 2), 50);

// Search / list groups. ?q=text&mine=1
router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.mine === '1') filter['members.user'] = req.user._id;
  else filter.isSwap = false;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 100)), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { course: rx }];
  }
  const groups = await Group.find(filter).sort({ createdAt: -1 }).limit(100)
    .populate('creator', 'name avatar').populate('members.user', 'name avatar').lean();
  // The next scheduled session of each group (shown on the group cards)
  const next = await StudySession.aggregate([
    { $match: { group: { $in: groups.map((g) => g._id) }, status: 'scheduled', sessionAt: { $gte: new Date() } } },
    { $sort: { sessionAt: 1 } }, { $group: { _id: '$group', at: { $first: '$sessionAt' }, topic: { $first: '$topic' } } },
  ]);
  const nextBy = Object.fromEntries(next.map((n) => [String(n._id), { at: n.at, topic: n.topic }]));
  res.json(groups.map((g) => ({
    ...g,
    memberCount: g.members.length,
    myRole: g.members.find((m) => String(m.user?._id) === String(req.user._id))?.role || null,
    requested: (g.requests || []).some((r) => String(r.user) === String(req.user._id)),
    memberPreview: g.members.slice(0, 3).map((m) => m.user).filter(Boolean),
    nextSession: nextBy[String(g._id)] || null,
    members: undefined, requests: undefined,
  })));
});

router.post('/', requireVerified, async (req, res) => {
  const name = clean(req.body.name, 120);
  if (!name) return res.status(400).json({ error: 'Group name is required.' });
  const g = await Group.create({
    name, description: clean(req.body.description, 1000), course: clean(req.body.course, 120),
    topic: clean(req.body.topic, 120), meets: clean(req.body.meets, 40),
    joinPolicy: req.body.joinPolicy === 'approval' ? 'approval' : 'open',
    creator: req.user._id, maxMembers: toMax(req.body.maxMembers),
    members: [{ user: req.user._id, role: 'creator' }],
  });
  res.json({ _id: g._id });
});

// Loads the group and the caller's role, or answers 404/403
async function loadGroup(req, res, needMember = true) {
  const g = await Group.findById(req.params.id);
  if (!g) { res.status(404).json({ error: 'Group not found.' }); return null; }
  req.myRole = g.roleOf(req.user._id);
  if (needMember && !req.myRole && req.user.role !== 'admin') { res.status(403).json({ error: 'Join the group to see this.' }); return null; }
  return g;
}

router.get('/:id', async (req, res) => {
  const g = await Group.findById(req.params.id).populate('creator', 'name avatar')
    .populate('members.user', 'name avatar isVerified lastSeen').populate('requests.user', 'name avatar department semester');
  if (!g) return res.status(404).json({ error: 'Group not found.' });
  const myRole = g.roleOf(req.user._id);
  if (g.isSwap && !myRole && req.user.role !== 'admin') return res.status(403).json({ error: 'This is a private swap room.' });
  const o = g.toObject();
  const requested = o.requests.some((r) => String(r.user?._id) === String(req.user._id));
  if (myRole !== 'creator' && req.user.role !== 'admin') o.requests = [];
  let swap = null;
  if (g.isSwap) {
    const { SwapRequest } = require('../models');
    const sw = await SwapRequest.findOne({ group: g._id }).lean();
    if (sw) {
      const done = await StudySession.countDocuments({ group: g._id, status: 'completed' });
      swap = { _id: sw._id, fromUser: sw.fromUser, toUser: sw.toUser, offerSkill: sw.offerSkill, wantSkill: sw.wantSkill, goalSessions: sw.goalSessions, sessionsDone: done, acceptedAt: sw.updatedAt };
    }
  }
  res.json({ ...o, myRole, requested, swap });
});

router.put('/:id', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (req.myRole !== 'creator') return res.status(403).json({ error: 'Only the creator can edit the group.' });
  const name = clean(req.body.name, 120);
  if (!name) return res.status(400).json({ error: 'Group name is required.' });
  Object.assign(g, {
    name, description: clean(req.body.description, 1000), course: clean(req.body.course, 120), maxMembers: toMax(req.body.maxMembers),
    topic: clean(req.body.topic, 120), meets: clean(req.body.meets, 40), joinPolicy: req.body.joinPolicy === 'approval' ? 'approval' : 'open',
  });
  await g.save();
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (req.myRole !== 'creator' && req.user.role !== 'admin') return res.status(403).json({ error: 'Only the creator can delete the group.' });
  await Promise.all([Message.deleteMany({ group: g._id }), Note.deleteMany({ group: g._id }), StudySession.deleteMany({ group: g._id }), g.deleteOne()]);
  res.json({ ok: true });
});

router.post('/:id/join', requireVerified, async (req, res) => {
  const g = await Group.findById(req.params.id);
  if (!g || g.isSwap) return res.status(404).json({ error: 'Group not found.' });
  if (g.roleOf(req.user._id)) return res.json({ ok: true });
  if (g.members.length >= g.maxMembers) return res.status(400).json({ error: 'This group is full.' });
  // "I approve requests" groups: ask the creator first
  if (g.joinPolicy === 'approval') {
    if (g.requests.some((r) => String(r.user) === String(req.user._id))) return res.json({ requested: true });
    await Group.updateOne({ _id: g._id }, { $push: { requests: { user: req.user._id } } });
    await notify(g.creator, 'group', `${req.user.name} asked to join "${g.name}".`, `/groups/${g._id}?tab=members`);
    return res.json({ requested: true });
  }
  // Atomic update: only joins if the group still has room (no race when two people join at once)
  const r = await Group.updateOne(
    { _id: g._id, 'members.user': { $ne: req.user._id }, [`members.${g.maxMembers - 1}`]: { $exists: false } },
    { $push: { members: { user: req.user._id, role: 'member' } } });
  if (!r.modifiedCount) return res.status(400).json({ error: 'This group is full.' });
  await notify(g.creator, 'group', `${req.user.name} joined your group "${g.name}".`, `/groups/${g._id}`);
  res.json({ ok: true });
});

// Creator answers a join request
router.post('/:id/requests/:userId/:answer', validId('userId'), async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (req.myRole !== 'creator') return res.status(403).json({ error: 'Only the creator can answer join requests.' });
  const uid = req.params.userId;
  if (!g.requests.some((r) => String(r.user) === String(uid))) return res.status(404).json({ error: 'Request not found.' });
  await Group.updateOne({ _id: g._id }, { $pull: { requests: { user: uid } } });
  if (req.params.answer === 'approve') {
    const r = await Group.updateOne(
      { _id: g._id, 'members.user': { $ne: uid }, [`members.${g.maxMembers - 1}`]: { $exists: false } },
      { $push: { members: { user: uid, role: 'member' } } });
    if (!r.modifiedCount) return res.status(400).json({ error: 'This group is full.' });
    await notify(uid, 'group', `You were accepted into "${g.name}".`, `/groups/${g._id}`);
  } else {
    await notify(uid, 'group', `Your request to join "${g.name}" was declined.`, '/groups');
  }
  res.json({ ok: true });
});

// Invite another student to a group I am in (from the Matches page): they get a notification with a link
router.post('/:id/invite', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  const uid = String(req.body.userId || '');
  if (!isId(uid) || uid === String(req.user._id)) return res.status(400).json({ error: 'Pick another student.' });
  if (g.isSwap) return res.status(400).json({ error: 'Swap rooms are private.' });
  if (g.roleOf(uid)) return res.status(400).json({ error: 'They are already in this group.' });
  await notify(uid, 'group', `${req.user.name} invited you to study in "${g.name}".`, `/groups/${g._id}`);
  res.json({ ok: true });
});

// Cancel my own join request
router.delete('/:id/request', async (req, res) => {
  await Group.updateOne({ _id: req.params.id }, { $pull: { requests: { user: req.user._id } } });
  res.json({ ok: true });
});

router.post('/:id/leave', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (req.myRole === 'creator') return res.status(400).json({ error: 'The creator cannot leave. Delete the group instead.' });
  await Group.updateOne({ _id: g._id }, { $pull: { members: { user: req.user._id } } });
  res.json({ ok: true });
});

router.delete('/:id/members/:userId', validId('userId'), async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (req.myRole !== 'creator') return res.status(403).json({ error: 'Only the creator can remove members.' });
  if (String(req.params.userId) === String(req.user._id)) return res.status(400).json({ error: 'You cannot remove yourself.' });
  await Group.updateOne({ _id: g._id }, { $pull: { members: { user: req.params.userId } } });
  await notify(req.params.userId, 'group', `You were removed from "${g.name}".`, '/groups');
  getIO()?.to(`user:${req.params.userId}`).emit('removed', { groupId: String(g._id) });
  res.json({ ok: true });
});

// ----- Chat history (new messages arrive over Socket.IO, see socket.js) -----
router.get('/:id/messages', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  const msgs = await Message.find({ group: g._id }).sort({ createdAt: -1 }).limit(100).populate('user', 'name avatar').lean();
  res.json(msgs.reverse());
});

// ----- Shared notes -----
router.get('/:id/notes', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  res.json(await Note.find({ group: g._id }).sort({ updatedAt: -1 }).populate('author', 'name avatar').populate('updatedBy', 'name avatar').lean());
});

router.post('/:id/notes', async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  const title = clean(req.body.title, 200), content = clean(req.body.content, 20000);
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });
  await Note.create({ group: g._id, author: req.user._id, title, content });
  const others = g.members.map((m) => m.user).filter((u) => String(u) !== String(req.user._id));
  await notifyMany(others, 'note', `${req.user.name} added a note: "${title}"`, `/groups/${g._id}?tab=notes`);
  res.json({ ok: true });
});

router.put('/:id/notes/:noteId', validId('noteId'), async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  const title = clean(req.body.title, 200), content = clean(req.body.content, 20000);
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });
  await Note.updateOne({ _id: req.params.noteId, group: g._id }, { title, content, updatedBy: req.user._id });
  res.json({ ok: true });
});

router.delete('/:id/notes/:noteId', validId('noteId'), async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  const filter = { _id: req.params.noteId, group: g._id };
  if (req.myRole !== 'creator' && req.user.role !== 'admin') filter.author = req.user._id;
  const r = await Note.deleteOne(filter);
  if (!r.deletedCount) return res.status(403).json({ error: 'Only the author or the group creator can delete this note.' });
  res.json({ ok: true });
});

module.exports = router;
