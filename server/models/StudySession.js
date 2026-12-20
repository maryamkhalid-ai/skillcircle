// Module 6: scheduled study sessions, with each member's accept/decline answer
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const sessionSchema = new mongoose.Schema({
  group: { type: ObjectId, ref: 'Group', required: true, index: true },
  createdBy: { type: ObjectId, ref: 'User', required: true },
  topic: { type: String, required: true, maxlength: 200 },
  sessionAt: { type: Date, required: true },
  durationMin: { type: Number, default: 60, min: 15, max: 480 },
  location: { type: String, maxlength: 255 },
  status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
  remind: { type: Boolean, default: true }, // send the 1-hour reminder
  reminderSent: { type: Boolean, default: false },
  responses: [{
    _id: false,
    user: { type: ObjectId, ref: 'User', required: true },
    response: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  }],
}, { timestamps: true });

module.exports = mongoose.model('StudySession', sessionSchema);
