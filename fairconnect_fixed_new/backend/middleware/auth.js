const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Verify JWT token
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'User not found' });
    next();
  } catch {
    res.status(401).json({ message: 'Token invalid or expired' });
  }
};

// Role-based guards
const isAdmin   = (req, res, next) => req.user?.role === 'admin'   ? next() : res.status(403).json({ message: 'Admin only' });
const isStudent = (req, res, next) => req.user?.role === 'student' ? next() : res.status(403).json({ message: 'Student only' });
const isCompany = (req, res, next) => req.user?.role === 'company' ? next() : res.status(403).json({ message: 'Company only' });
const isStudentOrCompany = (req, res, next) =>
  ['student', 'company'].includes(req.user?.role) ? next() : res.status(403).json({ message: 'Not authorized' });

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

module.exports = { protect, isAdmin, isStudent, isCompany, isStudentOrCompany, generateToken };
