// Extra: skill-swap requests. Accepting one creates a private 2-person group (chat, notes, sessions)
const router = require('express').Router();
const { SwapRequest, Group, User, StudySession } = require('../models');
const { requireLogin, requireVerified } = require('../middleware/auth');
const { notify } = require('../utils/notify');
const { clean, isId, validId } = require('../utils/helpers');

router.use(requireLogin);

router.get('/', async (req, res) => {
  const list = await SwapRequest.find({ $or: [{ fromUser: req.user._id }, { toUser: req.user._id }] })
    .sort({ createdAt: -1 }).populate('fromUser', 'name avatar department semester').populate('toUser', 'name avatar department semester').lean();
  // Progress of accepted swaps = completed sessions in their swap room
  const groups = list.filter((s) => s.group).map((s) => s.group);
  const done = await StudySession.aggregate([{ $match: { group: { $in: groups }, status: 'completed' } }, { $group: { _id: '$group', n: { $sum: 1 } } }]);
  const by = Object.fromEntries(done.map((d) => [String(d._id), d.n]));
  res.json(list.map((s) => ({ ...s, sessionsDone: s.group ? by[String(s.group)] || 0 : 0 })));
});

router.post('/', requireVerified, async (req, res) => {
  const toUser = String(req.body.toUser || '');
  if (!isId(toUser) || toUser === String(req.user._id) || !(await User.exists({ _id: toUser })))
    return res.status(400).json({ error: 'Pick another student.' });
  const offerSkill = clean(req.body.offerSkill, 80), wantSkill = clean(req.body.wantSkill, 80);
  if (!offerSkill || !wantSkill) return res.status(400).json({ error: 'Choose what you teach and what you want to learn.' });
  const [them, me] = await Promise.all([User.findById(toUser, 'blocked'), User.findById(req.user._id, 'blocked')]);
  if (them.blocked?.some((b) => String(b) === String(req.user._id)) || me.blocked?.some((b) => String(b) === toUser))
    return res.status(403).json({ error: 'You cannot send a request to this student.' });
  if (await SwapRequest.exists({ fromUser: req.user._id, toUser, status: 'pending' }))
    return res.status(409).json({ error: 'You already have a pending request with this student.' });
  const goal = Math.min(Math.max(Number(req.body.goalSessions) || 6, 1), 30);
  await SwapRequest.create({ fromUser: req.user._id, toUser, offerSkill, wantSkill, message: clean(req.body.message, 500), goalSessions: goal });
  await notify(toUser, 'swap', `${req.user.name} wants to swap: they teach ${offerSkill}, you teach ${wantSkill}.`, '/swaps');
  res.json({ ok: true });
});

router.post('/:id/:action', validId('id'), async (req, res) => {
  const { action } = req.params;
  if (!['accept', 'decline', 'cancel'].includes(action)) return res.status(404).json({ error: 'Unknown action.' });
  const sw = await SwapRequest.findById(req.params.id);
  if (!sw || sw.status !== 'pending') return res.status(400).json({ error: 'This request is no longer pending.' });
  const isReceiver = String(sw.toUser) === String(req.user._id), isSender = String(sw.fromUser) === String(req.user._id);
  if ((action === 'cancel' && !isSender) || (action !== 'cancel' && !isReceiver)) return res.status(403).json({ error: 'Not allowed.' });

  if (action === 'accept') {
    const g = await Group.create({
      name: `Swap: ${sw.offerSkill} ⇄ ${sw.wantSkill}`, topic: `${sw.offerSkill} and ${sw.wantSkill}`, description: sw.message, creator: sw.fromUser, maxMembers: 2, isSwap: true,
      members: [{ user: sw.fromUser, role: 'creator' }, { user: sw.toUser, role: 'member' }],
    });
    sw.status = 'accepted'; sw.group = g._id;
    await sw.save();
    await notify(sw.fromUser, 'swap', `${req.user.name} accepted your skill swap! Say hi in your new swap room.`, `/groups/${g._id}`);
    return res.json({ groupId: g._id });
  }
  sw.status = action === 'decline' ? 'declined' : 'cancelled';
  await sw.save();
  if (action === 'decline') await notify(sw.fromUser, 'swap', `${req.user.name} declined your skill swap request.`, '/swaps');
  res.json({ ok: true });
});

module.exports = router;
