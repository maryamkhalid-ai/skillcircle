// Module 5: live group chat with Socket.IO (+ online status, typing indicator, live notifications)
const { User, Group, Message } = require('./models');
const { isId } = require('./utils/helpers');

module.exports = function setupSocket(io, sessionMiddleware) {
  // Share the Express login session with Socket.IO
  io.engine.use(sessionMiddleware);

  async function emitPresence(groupId) {
    const sockets = await io.in(`group:${groupId}`).fetchSockets();
    io.to(`group:${groupId}`).emit('presence', { groupId, online: [...new Set(sockets.map((s) => s.data.userId))] });
  }
  async function isMember(groupId, userId) {
    if (!isId(groupId)) return false;
    return !!(await Group.exists({ _id: groupId, 'members.user': userId }));
  }

  // Look the user up before the connection opens, so no early "join-group" is missed on a slow database
  io.use(async (socket, next) => {
    try {
      const userId = socket.request.session?.userId;
      socket.user = userId && (await User.findOne({ _id: userId, status: 'active' }, 'name role avatar'));
      next(socket.user ? undefined : new Error('Please log in.'));
    } catch (e) { next(e); }
  });

  io.on('connection', (socket) => {
    const { user } = socket;
    socket.data.userId = String(user._id);
    socket.join(`user:${user._id}`); // personal room for notifications

    socket.on('join-group', async (groupId, ack) => {
      groupId = String(groupId);
      if (!(await isMember(groupId, user._id)) && user.role !== 'admin') return ack?.({ error: 'Not a member' });
      socket.join(`group:${groupId}`);
      ack?.({ ok: true });
      emitPresence(groupId);
    });

    socket.on('chat', async ({ groupId, content } = {}, ack) => {
      groupId = String(groupId);
      content = String(content || '').trim().slice(0, 2000);
      if (!content || !socket.rooms.has(`group:${groupId}`)) return ack?.({ error: 'Cannot send' });
      if (!(await isMember(groupId, user._id))) return ack?.({ error: 'You are no longer a member of this group.' });
      const m = await Message.create({ group: groupId, user: user._id, content });
      io.to(`group:${groupId}`).emit('chat', { _id: m._id, group: groupId, user: { _id: user._id, name: user.name, avatar: user.avatar }, content, createdAt: m.createdAt });
      ack?.({ ok: true });
    });

    socket.on('typing', ({ groupId, typing } = {}) => {
      groupId = String(groupId);
      if (socket.rooms.has(`group:${groupId}`))
        socket.to(`group:${groupId}`).emit('typing', { groupId, userId: String(user._id), name: user.name, typing: !!typing });
    });

    socket.on('leave-group', (groupId) => {
      socket.leave(`group:${groupId}`);
      emitPresence(String(groupId));
    });

    socket.on('disconnecting', () => {
      const groups = [...socket.rooms].filter((r) => r.startsWith('group:')).map((r) => r.slice(6));
      setTimeout(() => groups.forEach(emitPresence), 100);
    });
    socket.on('disconnect', () => { User.updateOne({ _id: user._id }, { lastSeen: new Date() }).catch(() => {}); });
  });
};
