// Module 5: chat messages
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const messageSchema = new mongoose.Schema({
  group: { type: ObjectId, ref: 'Group', required: true, index: true },
  user: { type: ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 2000 },
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
