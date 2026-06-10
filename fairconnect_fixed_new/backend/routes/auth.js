const express = require('express');
const posthog = require('../config/posthog');
const router  = express.Router();
const passport = require('passport');
const { body, validationResult } = require('express-validator');
const { User, Student, Company } = require('../models');
const { protect, generateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// ── REGISTER ─────────────────────────────────────────────────────────────────
router.post('/register', [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be 6+ chars'),
  body('role').isIn(['student', 'company']).withMessage('Role must be student or company'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, email, password, role, rollNumber, department, industry, location } = req.body;

  // Students must use NU email
  if (role === 'student' && !email.toLowerCase().endsWith('@nu.edu.pk')) {
    return res.status(400).json({ message: 'Students must register with a @nu.edu.pk email address' });
  }

  const existing = await User.findOne({ email });
  if (existing) return res.status(400).json({ message: 'Email already registered' });

  const isApproved = role === 'student';   // companies need admin approval
  const user = await User.create({ name, email, password, role, isApproved });

  if (role === 'student') {
    await Student.create({ userId: user._id, rollNumber, department });
  } else {
    await Company.create({ userId: user._id, industry, location });
  }

  // Companies don't get token - they need approval first
  if (user.role === 'company') {
    return res.status(201).json({ message: 'Company registered. Awaiting admin approval.', role: 'company' });
  }

  res.status(201).json({
    _id:        user._id,
    name:       user.name,
    email:      user.email,
    role:       user.role,
    isApproved: user.isApproved,
    token:      generateToken(user._id),
  });
}));

// ── LOGIN ─────────────────────────────────────────────────────────────────────
router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty(),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (user.role === 'company' && user.isRejected) {
    return res.status(403).json({ message: 'REJECTED: Your company account has been rejected by admin.' });
  }
  if (user.role === 'company' && !user.isApproved) {
    return res.status(403).json({ message: 'PENDING: Your account is pending admin approval.' });
  }

  posthog.capture(user._id.toString(), 'user_login', { role: user.role, email: user.email });

  res.json({
    _id:        user._id,
    name:       user.name,
    email:      user.email,
    role:       user.role,
    isApproved: user.isApproved,
    isRejected: user.isRejected || false,
    token:      generateToken(user._id),
  });
}));

// ── GOOGLE OAUTH ──────────────────────────────────────────────────────────────
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.CLIENT_URL}/login?error=oauth` }),
  (req, res) => {
    const token = generateToken(req.user._id);
    res.redirect(`${process.env.CLIENT_URL}/oauth-success?token=${token}&role=${req.user.role}`);
  }
);

// ── ME ────────────────────────────────────────────────────────────────────────
router.get('/me', protect, asyncHandler(async (req, res) => {
  res.json(req.user);
}));

// ── CHANGE PASSWORD ───────────────────────────────────────────────────────────
router.put('/password', protect, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);

  if (!(await user.matchPassword(currentPassword))) {
    return res.status(400).json({ message: 'Current password incorrect' });
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
}));

module.exports = router;

// GET company approval status (for polling)
router.get('/status', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('isApproved isRejected role name email');
  res.json({
    isApproved: user.isApproved,
    isRejected: user.isRejected,
    role:       user.role,
  });
}));
