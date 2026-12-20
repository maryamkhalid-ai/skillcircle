// Every minute: remind people about sessions starting in the next hour,
// and mark sessions as completed once they have ended.
const { StudySession, User } = require('../models');
const { notify, wantsEmail } = require('./notify');
const { sendMail } = require('./mailer');

async function runReminders() {
  const now = new Date();
  const soon = await StudySession.find({
    status: 'scheduled', reminderSent: false, remind: { $ne: false }, sessionAt: { $gte: now, $lte: new Date(now.getTime() + 60 * 60000) },
  });
  for (const s of soon) {
    s.reminderSent = true;
    await s.save();
    const ids = s.responses.filter((r) => r.response === 'accepted').map((r) => r.user);
    const people = await User.find({ _id: { $in: ids } }, 'name email');
    for (const p of people) {
      await notify(p._id, 'reminder', `Reminder: "${s.topic}" starts within the hour.`, '/sessions');
      if (await wantsEmail(p._id)) sendMail(p.email, `Reminder: ${s.topic} starts soon`,
        `<p>Hi ${p.name}, your session <b>${s.topic}</b> starts at ${s.sessionAt.toLocaleString()}${s.location ? ` (${s.location})` : ''}.</p>`);
    }
  }
  // Sessions whose end time has passed are completed
  const open = await StudySession.find({ status: 'scheduled', sessionAt: { $lt: now } }, 'sessionAt durationMin');
  const ended = open.filter((s) => s.sessionAt.getTime() + s.durationMin * 60000 < now.getTime()).map((s) => s._id);
  if (ended.length) await StudySession.updateMany({ _id: { $in: ended } }, { status: 'completed' });
}

function startReminderJob() {
  const tick = () => runReminders().catch((e) => console.error('[reminders]', e.message));
  tick();
  return setInterval(tick, 60 * 1000);
}

module.exports = { startReminderJob, runReminders };
