// Saves an in-app notification and pushes it live over Socket.IO
const Notification = require('../models/Notification');
const User = require('../models/User');

// Which setting on the Notifications page controls each notification type
const PREF_FOR = { swap: 'swap', session: 'session', reminder: 'session', group: 'group', note: 'group', rating: 'rating' };

let io = null;
const setIO = (s) => { io = s; };
const getIO = () => io;

async function notify(userId, type, message, link = null) {
  const pref = PREF_FOR[type];
  if (pref) {
    const u = await User.findById(userId, 'notifyPrefs').lean();
    if (u?.notifyPrefs && u.notifyPrefs[pref] === false) return null; // they turned this kind off
  }
  const n = await Notification.create({ user: userId, type, message, link });
  if (io) io.to(`user:${userId}`).emit('notification', n.toObject());
  return n;
}

async function notifyMany(userIds, type, message, link) {
  await Promise.all(userIds.map((id) => notify(id, type, message, link)));
}

// Should this person get email copies?
async function wantsEmail(userId) {
  const u = await User.findById(userId, 'notifyPrefs').lean();
  return u?.notifyPrefs?.email !== false;
}

module.exports = { notify, notifyMany, setIO, getIO, wantsEmail };
