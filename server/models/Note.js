// Module 5: shared notes
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const noteSchema = new mongoose.Schema({
  group: { type: ObjectId, ref: 'Group', required: true, index: true },
  author: { type: ObjectId, ref: 'User', required: true },
  updatedBy: { type: ObjectId, ref: 'User' },
  title: { type: String, required: true, maxlength: 200 },
  content: { type: String, required: true, maxlength: 20000 },
}, { timestamps: true });

module.exports = mongoose.model('Note', noteSchema);
