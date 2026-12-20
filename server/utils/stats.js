// Ratings, points and badges, computed with MongoDB aggregation
const mongoose = require('mongoose');
const { Rating, StudySession, SwapRequest, Group, Note, Report } = require('../models');

const oid = (id) => new mongoose.Types.ObjectId(String(id));

async function ratingSummary(userIds) {
  const rows = await Rating.aggregate([
    { $match: { ratee: { $in: userIds.map(oid) } } },
    { $group: { _id: '$ratee', avg: { $avg: '$stars' }, count: { $sum: 1 } } },
  ]);
  const map = {};
  for (const r of rows) map[String(r._id)] = { avgRating: Math.round(r.avg * 10) / 10, ratingCount: r.count };
  return map;
}

async function sessionsDone(userId) {
  return StudySession.countDocuments({ status: 'completed', responses: { $elemMatch: { user: userId, response: 'accepted' } } });
}

// Points: 20 per session taught (organised), 10 per session joined, 5 per review written.
// userIds = null means everybody. since = only count activity after this date (for "This month").
const POINTS = { taught: 20, joined: 10, review: 5 };
async function pointsFor(userIds = null, since = null) {
  const sessionMatch = { status: 'completed' };
  if (since) sessionMatch.sessionAt = { $gte: since };
  const userMatch = userIds ? { 'responses.user': { $in: userIds.map(oid) } } : {};
  const ratingMatch = {};
  if (since) ratingMatch.createdAt = { $gte: since };
  if (userIds) ratingMatch.rater = { $in: userIds.map(oid) };

  const [sessions, reviews] = await Promise.all([
    StudySession.aggregate([
      { $match: sessionMatch }, { $unwind: '$responses' }, { $match: { 'responses.response': 'accepted', ...userMatch } },
      { $group: {
        _id: '$responses.user',
        taught: { $sum: { $cond: [{ $eq: ['$createdBy', '$responses.user'] }, 1, 0] } },
        joined: { $sum: { $cond: [{ $eq: ['$createdBy', '$responses.user'] }, 0, 1] } },
      } },
    ]),
    Rating.aggregate([{ $match: ratingMatch }, { $group: { _id: '$rater', n: { $sum: 1 } } }]),
  ]);
  const map = {};
  const get = (id) => (map[String(id)] ||= { taught: 0, joined: 0, reviews: 0, points: 0 });
  for (const s of sessions) Object.assign(get(s._id), { taught: s.taught, joined: s.joined });
  for (const r of reviews) get(r._id).reviews = r.n;
  for (const v of Object.values(map)) v.points = v.taught * POINTS.taught + v.joined * POINTS.joined + v.reviews * POINTS.review;
  return map;
}

// Everything the profile, dashboard and leaderboard show about one person
async function profileStats(user) {
  const id = user._id;
  const [rating, pts, swapsDone, groupsStarted, notes, reports] = await Promise.all([
    ratingSummary([id]).then((m) => m[String(id)] || { avgRating: null, ratingCount: 0 }),
    pointsFor([id]).then((m) => m[String(id)] || { taught: 0, joined: 0, reviews: 0, points: 0 }),
    SwapRequest.countDocuments({ status: 'accepted', $or: [{ fromUser: id }, { toUser: id }] }),
    Group.countDocuments({ creator: id, isSwap: false, 'members.2': { $exists: true } }),
    Note.countDocuments({ author: id }),
    Report.countDocuments({ reported: id, status: { $ne: 'dismissed' } }),
  ]);
  const sessions = pts.taught + pts.joined;
  const badges = [
    { key: 'first-swap', name: 'First swap', desc: 'Finish your first skill swap', earned: swapsDone >= 1 },
    { key: 'top-rated', name: 'Top rated', desc: 'Keep a 4.5+ average', earned: rating.ratingCount >= 2 && rating.avgRating >= 4.5 },
    { key: 'mentor', name: 'Helpful mentor', desc: 'Teach 5 sessions', earned: pts.taught >= 5 },
    { key: 'group-starter', name: 'Group starter', desc: 'Create a group with 3+ members', earned: groupsStarted >= 1 },
    { key: 'ten-sessions', name: '10 sessions', desc: 'Join 10 sessions', earned: sessions >= 10 },
    { key: 'note-master', name: 'Note master', desc: 'Write 10 shared notes', earned: notes >= 10 },
    { key: 'five-swaps', name: '5 swaps', desc: 'Complete 5 swaps', earned: swapsDone >= 5 },
    { key: 'trusted', name: 'Trusted', desc: '20 reviews, no reports', earned: rating.ratingCount >= 20 && reports === 0 },
  ];
  return { ...rating, points: pts.points, taught: pts.taught, joined: pts.joined, reviewsWritten: pts.reviews, sessionsDone: sessions, swapsDone, notesWritten: notes, badges };
}

module.exports = { ratingSummary, sessionsDone, pointsFor, profileStats, POINTS };
