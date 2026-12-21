// Fills the database with an admin account and demo data.
// WARNING: this clears all SkillCircle data first. Run: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { connectDB, MONGO_URI } = require('../config/db');
const M = require('../models');

// A date `offsetDays` from today at hour:minute (local time)
const day = (offsetDays, hour = 17, minute = 0) => { const d = new Date(); d.setDate(d.getDate() + offsetDays); d.setHours(hour, minute, 0, 0); return d; };
const inHours = (h) => new Date(Date.now() + h * 3600e3);
const ago = (minutes) => new Date(Date.now() - minutes * 60e3);
const slot = (d, start, end) => ({ day: d, start, end });
const skill = (name, type, level = 'intermediate') => ({ name, type, level });
const accepted = (...users) => users.map((u) => ({ user: u._id, response: 'accepted' }));

(async () => {
  // The default passwords are published in the README, so they are only allowed on a local database
  const isLocal = /^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(MONGO_URI);
  if (!isLocal && process.env.ALLOW_DEMO_PASSWORDS !== 'true' && (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD === 'admin123' || !process.env.DEMO_PASSWORD || process.env.DEMO_PASSWORD === 'Password123'))
    throw new Error('This is an online database. Set your own ADMIN_PASSWORD and DEMO_PASSWORD first.');
  await connectDB();
  await Promise.all(Object.values(M).map((Model) => Model.deleteMany({})));
  await Promise.all(Object.values(M).map((Model) => Model.syncIndexes()));

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@skillcircle.local';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
  await M.User.create({ name: 'Site Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPass, 10), role: 'admin', isVerified: true });

  const demoPass = process.env.DEMO_PASSWORD || 'Password123';
  const pw = await bcrypt.hash(demoPass, 10);
  const mk = (o) => M.User.create({ passwordHash: pw, isVerified: true, bio: `${o.department} student, semester ${o.semester}.`, lastSeen: ago(30), ...o });

  const maryam = await mk({ name: 'Maryam Khalid', email: 'maryam@st.ist.edu.pk', department: 'BS Computer Science', semester: 5, avatar: 'preset:hijabi',
    bio: '5th semester CS student. I love front-end and want to get better at Python.',
    courses: ['Database Systems', 'Web Technologies', 'Linear Algebra'],
    skills: [skill('React', 'offer', 'expert'), skill('JavaScript', 'offer'), skill('Canva Design', 'offer'), skill('Python', 'want', 'beginner'), skill('Public Speaking', 'want', 'beginner')],
    availability: [slot('Mon', '09:00', '12:00'), slot('Wed', '12:00', '15:00'), slot('Thu', '15:00', '18:00'), slot('Mon', '15:00', '18:00'), slot('Sat', '09:00', '12:00'), slot('Thu', '18:00', '21:00')] });
  const ali = await mk({ name: 'Ali Raza', email: 'ali@st.ist.edu.pk', department: 'BS Computer Science', semester: 5, avatar: 'preset:coder',
    courses: ['Web Technologies', 'Database Systems', 'Operating Systems'],
    skills: [skill('Python', 'offer', 'expert'), skill('JavaScript', 'offer'), skill('React', 'want', 'beginner'), skill('Graphic Design', 'want', 'beginner')],
    availability: [slot('Mon', '15:00', '19:00'), slot('Thu', '15:00', '18:00')] });
  const ayesha = await mk({ name: 'Ayesha Malik', email: 'ayesha@st.ist.edu.pk', department: 'BS Computer Science', semester: 5, avatar: 'preset:artist',
    courses: ['Web Technologies', 'Database Systems'],
    skills: [skill('Graphic Design', 'offer', 'expert'), skill('Figma', 'offer', 'expert'), skill('Python', 'want', 'beginner')],
    availability: [slot('Mon', '17:00', '20:00'), slot('Thu', '14:00', '17:00')] });
  const bilal = await mk({ name: 'Bilal Ahmed', email: 'bilal@st.ist.edu.pk', department: 'BS Electrical', semester: 3,
    courses: ['Linear Algebra', 'Database Systems', 'Web Technologies'],
    skills: [skill('MATLAB', 'offer'), skill('English Writing', 'offer', 'expert'), skill('JavaScript', 'want', 'beginner'), skill('UI Design', 'want', 'beginner')],
    availability: [slot('Wed', '16:00', '19:00'), slot('Sat', '10:00', '13:00')] });
  const fatima = await mk({ name: 'Fatima Noor', email: 'fatima@st.ist.edu.pk', department: 'BS Software Engineering', semester: 5, avatar: 'preset:reader',
    courses: ['Web Technologies', 'Database Systems', 'Linear Algebra'],
    skills: [skill('SQL', 'offer', 'expert'), skill('English Writing', 'offer'), skill('JavaScript', 'want', 'beginner')],
    availability: [slot('Mon', '15:00', '18:00'), slot('Wed', '12:00', '15:00')] });
  const sara = await mk({ name: 'Sara Nadeem', email: 'sara@st.ist.edu.pk', department: 'BS Computer Science', semester: 5, avatar: 'preset:rose',
    courses: ['Web Technologies'],
    skills: [skill('Public Speaking', 'offer', 'expert'), skill('Canva Design', 'want', 'beginner')],
    availability: [slot('Sat', '09:00', '12:00'), slot('Thu', '18:00', '21:00')] });
  const hamza = await mk({ name: 'Hamza Shahid', email: 'hamza@st.ist.edu.pk', department: 'BS Computer Science', semester: 5, avatar: 'preset:cap',
    courses: ['Operating Systems'],
    skills: [skill('Figma', 'offer', 'expert'), skill('JavaScript', 'want', 'beginner')],
    availability: [slot('Thu', '15:00', '18:00')] });
  const usman = await mk({ name: 'Usman Tariq', email: 'usman@gmail.com', department: 'Aerospace', semester: 1, isVerified: false,
    courses: ['Calculus'], skills: [skill('Video Editing', 'offer'), skill('Graphic Design', 'want', 'beginner')],
    availability: [slot('Sun', '12:00', '15:00')] });

  // ----- Study groups -----
  const web = await M.Group.create({ name: 'Web Tech study circle', description: 'We revise Express, MongoDB, React and Socket.IO together before the viva.',
    course: 'Web Technologies', topic: 'Express and React', meets: 'Weekly', creator: maryam._id, maxMembers: 8,
    members: [{ user: maryam._id, role: 'creator' }, { user: ayesha._id }, { user: ali._id }, { user: bilal._id }, { user: fatima._id }] });
  const sql = await M.Group.create({ name: 'SQL joins sprint', description: 'Joins, normalization and past papers.', course: 'Database Systems', topic: 'SQL joins',
    meets: 'Twice a week', creator: fatima._id, maxMembers: 6, members: [{ user: fatima._id, role: 'creator' }, { user: maryam._id }, { user: ali._id }] });
  await M.Group.create({ name: 'Python from zero', description: 'A skill circle for complete beginners.', topic: 'Python basics', meets: 'Weekly',
    joinPolicy: 'approval', creator: ali._id, maxMembers: 10, members: [{ user: ali._id, role: 'creator' }, { user: hamza._id }, { user: ayesha._id }],
    requests: [{ user: usman._id }] });
  const la = await M.Group.create({ name: 'Linear Algebra help desk', description: 'Matrices, vector spaces and eigenvalues.', course: 'Linear Algebra', topic: 'Eigenvalues',
    meets: 'Weekly', creator: bilal._id, maxMembers: 8, members: [{ user: bilal._id, role: 'creator' }, { user: fatima._id }] });
  await M.Group.create({ name: 'Figma for beginners', description: 'Learn layouts, components and prototyping.', topic: 'UI design', meets: 'Weekly',
    creator: hamza._id, maxMembers: 8, members: [{ user: hamza._id, role: 'creator' }, { user: sara._id }] });

  await M.Message.create([
    { group: web._id, user: ayesha._id, content: 'Has anyone finished the Express routes lab? Stuck on middleware order.', createdAt: ago(80) },
    { group: web._id, user: maryam._id, content: 'Yes! Auth middleware has to come before the routes. I added a note with the code.', createdAt: ago(76) },
    { group: web._id, user: ali._id, content: 'Perfect, see you at the session. I will bring the ER diagram too.', createdAt: ago(70) },
    { group: web._id, user: fatima._id, content: 'Can someone pin the lab PDF?', createdAt: ago(59) },
    { group: sql._id, user: fatima._id, content: 'Revision is on, bring your past paper questions.', createdAt: ago(200) },
  ]);
  await M.Note.create([
    { group: web._id, author: maryam._id, title: 'Express middleware order',
      content: 'Middleware runs in the order you add it with **app.use()**. Anything that reads the body or checks login must come before the routes that need it.\n\n1. express.json() to read the request body\n2. session and the auth check\n3. the routes: /api/groups, /api/sessions\n4. the error handler, always last\n\n```\napp.use(express.json());\napp.use(session(options));\napp.use(\'/api/groups\', requireLogin, groupRoutes);\napp.use(errorHandler);\n```' },
    { group: web._id, author: ali._id, title: 'Lab 6: REST API checklist', content: '- GET returns a list\n- POST checks the body\n- Errors return JSON with an error field' },
    { group: web._id, author: fatima._id, title: 'MongoDB vs MySQL summary', content: 'MongoDB stores documents (JSON-like), MySQL stores rows in tables.\nUse **embedding** for data you always read together.' },
  ]);

  // ----- Sessions in groups -----
  const pastWeb = await M.StudySession.create({ group: web._id, createdBy: maryam._id, topic: 'React hooks revision', sessionAt: day(-6, 16),
    durationMin: 90, location: 'Library room 3', status: 'completed', reminderSent: true, responses: accepted(maryam, ayesha, ali, fatima) });
  const pastSql = await M.StudySession.create({ group: sql._id, createdBy: fatima._id, topic: 'Normalization practice', sessionAt: day(-3, 15),
    durationMin: 60, location: 'Lab 4', status: 'completed', reminderSent: true, responses: accepted(fatima, maryam, ali) });
  await M.StudySession.create({ group: web._id, createdBy: ali._id, topic: 'Express routes and middleware', sessionAt: day(2, 16), location: 'Library room 3',
    responses: [{ user: ali._id, response: 'accepted' }, { user: maryam._id }, { user: ayesha._id, response: 'accepted' }, { user: bilal._id }, { user: fatima._id, response: 'accepted' }] });
  await M.StudySession.create({ group: sql._id, createdBy: fatima._id, topic: 'SQL joins revision', sessionAt: inHours(26), location: 'Lab 4',
    responses: accepted(fatima, maryam, ali) });
  await M.StudySession.create({ group: la._id, createdBy: bilal._id, topic: 'Eigenvalues past paper', sessionAt: day(5, 12), location: 'Room B-12',
    responses: [{ user: bilal._id, response: 'accepted' }, { user: fatima._id }] });

  // ----- Skill swaps -----
  const swapRoom = await M.Group.create({ name: 'Swap: Python ⇄ React', topic: 'Python and React', description: 'Can we do 1 hour each, twice a week?', creator: ali._id, maxMembers: 2, isSwap: true,
    members: [{ user: ali._id, role: 'creator' }, { user: maryam._id }] });
  await M.SwapRequest.create({ fromUser: ali._id, toUser: maryam._id, offerSkill: 'Python', wantSkill: 'React', message: 'Can we do 1 hour each, twice a week?',
    status: 'accepted', group: swapRoom._id, goalSessions: 8 });
  const swapSessions = await M.StudySession.create([1, 2, 3].map((n) => ({ group: swapRoom._id, createdBy: n % 2 ? ali._id : maryam._id,
    topic: ['Python lists and loops', 'React useState', 'Python functions'][n - 1], sessionAt: day(-12 + n * 3, 19, 30), location: 'Online video call',
    status: 'completed', reminderSent: true, responses: accepted(ali, maryam) })));
  await M.StudySession.create({ group: swapRoom._id, createdBy: ali._id, topic: 'Python basics swap', sessionAt: day(2, 19, 30), location: 'Online video call',
    responses: [{ user: ali._id, response: 'accepted' }, { user: maryam._id }] });
  await M.Message.create([
    { group: swapRoom._id, user: ali._id, content: 'Today I can show you list comprehensions. Then you teach me useState?', createdAt: ago(1500) },
    { group: swapRoom._id, user: maryam._id, content: 'Deal! I made a tiny counter app for practice.', createdAt: ago(1497) },
    { group: swapRoom._id, user: ali._id, content: 'Perfect. Sending you the Python exercise sheet now.', createdAt: ago(1496) },
  ]);
  await M.SwapRequest.create({ fromUser: sara._id, toUser: maryam._id, offerSkill: 'Public Speaking', wantSkill: 'Canva Design', message: 'I run the debate society, happy to help!', goalSessions: 6 });
  await M.SwapRequest.create({ fromUser: bilal._id, toUser: maryam._id, offerSkill: 'English Writing', wantSkill: 'JavaScript', message: 'Need JS for my project, can help with essays.', goalSessions: 4 });
  await M.SwapRequest.create({ fromUser: maryam._id, toUser: hamza._id, offerSkill: 'JavaScript', wantSkill: 'Figma', message: 'Figma for JavaScript?', goalSessions: 6, createdAt: ago(1440) });

  // ----- Ratings -----
  await M.Rating.create([
    { session: swapSessions[1]._id, rater: ali._id, ratee: maryam._id, stars: 5, tags: ['Explains clearly', 'Patient'], review: 'Explained React hooks so simply. Patient and well prepared.' },
    { session: pastWeb._id, rater: ayesha._id, ratee: maryam._id, stars: 5, tags: ['Good material'], review: 'Super helpful in our study group. Shared great notes!' },
    { session: pastWeb._id, rater: fatima._id, ratee: maryam._id, stars: 4, tags: ['On time'], review: 'Well organised session.' },
    { session: swapSessions[0]._id, rater: maryam._id, ratee: ali._id, stars: 5, tags: ['Explains clearly'], review: 'Clear examples and very patient.' },
    { session: pastSql._id, rater: maryam._id, ratee: fatima._id, stars: 5, review: 'Best SQL explanation ever.' },
    { session: pastWeb._id, rater: maryam._id, ratee: ayesha._id, stars: 4, review: 'Great diagrams.' },
  ]);

  await M.Report.create({ reporter: fatima._id, reported: usman._id, category: 'Spam or something else', reason: 'Spam or something else: Sent spam links in a swap request.' });

  await M.Notification.create([
    { user: maryam._id, type: 'swap', message: 'Sara Nadeem wants to swap: they teach Public Speaking, you teach Canva Design.', link: '/swaps', createdAt: ago(2) },
    { user: maryam._id, type: 'group', message: 'Fatima Noor joined your group "Web Tech study circle".', link: `/groups/${web._id}`, createdAt: ago(60) },
    { user: maryam._id, type: 'rating', message: 'Ayesha Malik gave you 5 stars for "React hooks revision".', link: `/profile/${maryam._id}`, isRead: true, createdAt: ago(1500) },
    { user: maryam._id, type: 'note', message: 'Ali Raza added a note: "Lab 6: REST API checklist"', link: `/groups/${web._id}?tab=notes`, isRead: true, createdAt: ago(3000) },
  ]);

  console.log(`\nDatabase ready.\n  Admin:    ${adminEmail} / ${isLocal ? adminPass : '(your ADMIN_PASSWORD)'}\n  Students: maryam@st.ist.edu.pk, ali@, ayesha@, bilal@, fatima@, sara@, hamza@st.ist.edu.pk / ${isLocal ? demoPass : '(your DEMO_PASSWORD)'}\n`);
  await mongoose.disconnect();
})().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
