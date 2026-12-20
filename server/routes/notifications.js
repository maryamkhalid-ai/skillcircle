// The notification bell
const router = require('express').Router();
const { Notification } = require('../models');
const { requireLogin } = require('../middleware/auth');
const { validId } = require('../utils/helpers');

router.use(requireLogin);

router.get('/', async (req, res) => {
  res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean());
});

router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ ok: true });
});

router.post('/:id/read', validId('id'), async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { isRead: true });
  res.json({ ok: true });
});

module.exports = router;
