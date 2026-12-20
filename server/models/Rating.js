// Module 7: ratings and reviews
const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const ratingSchema = new mongoose.Schema({
  session: { type: ObjectId, ref: 'StudySession', required: true },
  rater: { type: ObjectId, ref: 'User', required: true },
  ratee: { type: ObjectId, ref: 'User', required: true, index: true },
  stars: { type: Number, required: true, min: 1, max: 5 },
  review: { type: String, maxlength: 500 },
  tags: [{ type: String, maxlength: 40 }], // "What went well?" e.g. Explains clearly
}, { timestamps: true });

ratingSchema.index({ session: 1, rater: 1, ratee: 1 }, { unique: true });

module.exports = mongoose.model('Rating', ratingSchema);
