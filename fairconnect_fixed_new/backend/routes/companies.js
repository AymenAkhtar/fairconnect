const express = require('express');
const router  = express.Router();
const { User, Company } = require('../models');
const { protect, isAdmin, isCompany } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { asyncHandler } = require('../middleware/errorHandler');

// GET all approved companies
router.get('/', asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = { role: 'company', isApproved: true };

  let users = await User.find(filter).select('-password');

  if (search) users = users.filter(u => u.name.match(new RegExp(search, 'i')));

  const companies = await Promise.all(users.map(async (u) => {
    const profile = await Company.findOne({ userId: u._id });
    return { ...u.toObject(), profile };
  }));

  res.json(companies);
}));

// GET pending companies (admin only)
router.get('/pending', protect, isAdmin, asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'company', isApproved: false }).select('-password');
  const companies = await Promise.all(users.map(async (u) => {
    const profile = await Company.findOne({ userId: u._id });
    return { ...u.toObject(), profile };
  }));
  res.json(companies);
}));

// GET all companies list for admin
router.get('/all', protect, isAdmin, asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'company' }).select('-password').sort({ createdAt: -1 });
  const companies = await Promise.all(users.map(async (u) => {
    const profile = await Company.findOne({ userId: u._id });
    return { ...u.toObject(), profile };
  }));
  res.json(companies);
}));

// GET company profile by id
router.get('/:id', asyncHandler(async (req, res) => {
  const user    = await User.findById(req.params.id).select('-password');
  const profile = await Company.findOne({ userId: req.params.id });
  if (!user) return res.status(404).json({ message: 'Company not found' });
  res.json({ ...user.toObject(), profile });
}));

// POST approve company (admin)
router.post('/approve/:id', protect, isAdmin, asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
  if (!user) return res.status(404).json({ message: 'Company not found' });
  res.json({ message: `${user.name} approved`, user });
}));

// POST reject company (admin)
router.post('/reject/:id', protect, isAdmin, asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isApproved: false, isRejected: true }, { new: true });
  if (!user) return res.status(404).json({ message: 'Company not found' });
  res.json({ message: 'Company rejected', userId: user._id });
}));

// POST un-reject company (admin)
router.post('/unreject/:id', protect, isAdmin, asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { isRejected: false });
  res.json({ message: 'Company un-rejected' });
}));

// PUT update company profile (company only)
// FIX: Compare both as strings to avoid ObjectId vs string mismatch (was causing 403)
router.put('/:id', protect, isCompany, upload.single('logo'), asyncHandler(async (req, res) => {
  if (req.user._id.toString() !== req.params.id.toString()) {
    return res.status(403).json({ message: 'You can only update your own profile' });
  }

  // Validate fields
  const { website, phone, founded } = req.body;
  if (website && website.trim() && !/^https?:\/\/.+/.test(website.trim()) && !website.includes('.')) {
    return res.status(400).json({ message: 'Please enter a valid website URL (e.g. https://company.com)' });
  }
  if (phone && phone.trim() && !/^[\d\s\+\-\(\)]{7,20}$/.test(phone.trim())) {
    return res.status(400).json({ message: 'Please enter a valid phone number' });
  }
  if (founded && founded.trim() && !/^\d{4}$/.test(founded.trim())) {
    return res.status(400).json({ message: 'Founded year must be a 4-digit year (e.g. 2011)' });
  }

  const update = { ...req.body, updatedAt: Date.now() };
  if (req.file) update.logo = req.file.filename;

  const profile = await Company.findOneAndUpdate(
    { userId: req.params.id },
    update,
    { new: true, upsert: true }
  );

  if (req.body.name) await User.findByIdAndUpdate(req.params.id, { name: req.body.name });

  res.json(profile);
}));

module.exports = router;
