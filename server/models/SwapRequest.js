// Extra: skill-swap requests
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const swapSchema = new mongoose.Schema({
  fromUser: { type: ObjectId, ref: 'User', required: true },
  toUser: { type: ObjectId, ref: 'User', required: true },
  offerSkill: { type: String, required: true, maxlength: 80 }, // what fromUser teaches
  wantSkill: { type: String, required: true, maxlength: 80 },  // what fromUser wants to learn
  message: { type: String, maxlength: 500 },
  goalSessions: { type: Number, default: 6, min: 1, max: 30 }, // planned sessions, used for the progress ring
  status: { type: String, enum: ['pending', 'accepted', 'declined', 'cancelled'], default: 'pending' },
  group: { type: ObjectId, ref: 'Group' },
}, { timestamps: true });

module.exports = mongoose.model('SwapRequest', swapSchema);
