const mongoose = require('mongoose');

// Trim a string and cut it to a max length ('' for anything that is not a string)
const clean = (v, max = 255) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const isId = (id) => mongoose.isValidObjectId(id) && String(new mongoose.Types.ObjectId(String(id))) === String(id);

// Escape user text before using it inside a RegExp (search boxes)
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Express middleware: 404 if :param is not a valid MongoDB id
const validId = (...params) => (req, res, next) => {
  for (const p of params) if (!isId(req.params[p])) return res.status(404).json({ error: 'Not found.' });
  next();
};

module.exports = { clean, isId, escapeRegex, validId };
