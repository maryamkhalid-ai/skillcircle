// Route guards that use the login session
const { User } = require('../models');

async function requireLogin(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Please log in first.' });
  const user = await User.findById(req.session.userId, 'name role status isVerified');
  if (!user || user.status === 'blocked') {
    req.session.destroy(() => {});
    return res.status(403).json({ error: 'Your account is blocked or no longer exists.' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
  next();
}

// Only verified students can create/join groups or send swap requests
function requireVerified(req, res, next) {
  if (req.user.role === 'admin' || req.user.isVerified) return next();
  res.status(403).json({ error: 'Your profile is not verified yet. Verify your university email or wait for admin approval.' });
}

module.exports = { requireLogin, requireAdmin, requireVerified };
