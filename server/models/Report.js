// Module 8: user reports for the admin
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const reportSchema = new mongoose.Schema({
  reporter: { type: ObjectId, ref: 'User', required: true },
  reported: { type: ObjectId, ref: 'User', required: true },
  category: { type: String, maxlength: 60 },
  reason: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
