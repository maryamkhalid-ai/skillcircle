// Module 3: study groups (members are embedded). isSwap = private 2-person room made from an accepted skill swap
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, maxlength: 1000 },
  course: { type: String, trim: true, maxlength: 120 },
  topic: { type: String, trim: true, maxlength: 120 },
  meets: { type: String, trim: true, maxlength: 40 },               // e.g. Weekly
  joinPolicy: { type: String, enum: ['open', 'approval'], default: 'open' },
  requests: [{ _id: false, user: { type: ObjectId, ref: 'User', required: true }, at: { type: Date, default: Date.now } }],
  creator: { type: ObjectId, ref: 'User', required: true },
  maxMembers: { type: Number, default: 10, min: 2, max: 50 },
  isSwap: { type: Boolean, default: false },
  members: [{
    _id: false,
    user: { type: ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['creator', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

groupSchema.index({ name: 'text', description: 'text', course: 'text', topic: 'text' });
groupSchema.index({ 'members.user': 1 });

// Returns 'creator', 'member' or null
groupSchema.methods.roleOf = function (userId) {
  const m = this.members.find((x) => String(x.user._id || x.user) === String(userId));
  return m ? m.role : null;
};

module.exports = mongoose.model('Group', groupSchema);
