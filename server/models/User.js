// Module 1 + 2: a student or admin, with profile, skills, courses and free time embedded in the same document
const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  type: { type: String, enum: ['offer', 'want'], required: true },
  level: { type: String, enum: ['beginner', 'intermediate', 'expert'], default: 'intermediate' },
});

const slotSchema = new mongoose.Schema({
  day: { type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], required: true },
  start: { type: String, match: /^\d{2}:\d{2}$/, required: true }, // "16:00"
  end: { type: String, match: /^\d{2}:\d{2}$/, required: true },
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  department: { type: String, trim: true, maxlength: 100 },
  semester: { type: Number, min: 1, max: 8 },
  bio: { type: String, maxlength: 500 },
  isVerified: { type: Boolean, default: false },
  verifyToken: { type: String, select: false },
  resetToken: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  status: { type: String, enum: ['active', 'blocked'], default: 'active' },
  lastSeen: Date,
  courses: [{ type: String, trim: true, maxlength: 120 }],
  skills: [skillSchema],
  availability: [slotSchema],
  // Profile picture: '' = initials, 'preset:<key>' = one of the built-in avatars, 'photo:<time>' = uploaded picture (stored in `photo`)
  avatar: { type: String, default: '', maxlength: 40 },
  photo: { type: { data: Buffer, contentType: String }, select: false },
  blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // people this user blocked
  notifyPrefs: {
    swap: { type: Boolean, default: true },
    session: { type: Boolean, default: true },
    group: { type: Boolean, default: true },
    rating: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
  },
  warnings: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
