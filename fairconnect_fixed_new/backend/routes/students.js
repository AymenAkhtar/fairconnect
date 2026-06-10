const express = require('express');
const router  = express.Router();
const { User, Student, Application } = require('../models');
const { protect, isAdmin, isStudent } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { asyncHandler } = require('../middleware/errorHandler');

// GET all students (admin)
router.get('/', protect, isAdmin, asyncHandler(async (req, res) => {
  const { search, department } = req.query;
  const userFilter = { role: 'student' };

  let users = await User.find(userFilter).select('-password');
  if (search) users = users.filter(u => u.name.match(new RegExp(search, 'i')));

  const students = await Promise.all(users.map(async (u) => {
    const profile = await Student.findOne({ userId: u._id });
    if (department && profile?.department !== department) return null;
    const appCount = await Application.countDocuments({ studentId: u._id });
    return { ...u.toObject(), profile, appCount };
  }));

  res.json(students.filter(Boolean));
}));

// GET student profile
router.get('/profile', protect, isStudent, asyncHandler(async (req, res) => {
  const profile = await Student.findOne({ userId: req.user._id });
  res.json({ user: req.user, profile });
}));

// GET student by id
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const user    = await User.findById(req.params.id).select('-password');
  const profile = await Student.findOne({ userId: req.params.id });
  if (!user) return res.status(404).json({ message: 'Student not found' });
  res.json({ user, profile });
}));

// PUT update student profile
router.put('/profile', protect, isStudent, asyncHandler(async (req, res) => {
  // Handle both multipart and JSON
  const runUpload = upload.single('resume');
  await new Promise((resolve) => runUpload(req, res, resolve));
  const { phone, department, gpa, graduationYear, location, bio, skills, rollNumber } = req.body;

  const update = { phone, department, gpa, graduationYear, location, bio, rollNumber, updatedAt: Date.now() };
  if (skills) update.skills = typeof skills === 'string' ? JSON.parse(skills) : skills;
  if (req.file) update.resume = req.file.filename;

  const profile = await Student.findOneAndUpdate(
    { userId: req.user._id },
    update,
    { new: true, upsert: true }
  );

  // Update user name if changed
  if (req.body.name) await User.findByIdAndUpdate(req.user._id, { name: req.body.name });

  res.json(profile);
}));

// PUT deactivate/reactivate student (admin)
router.put('/:id/deactivate', protect, isAdmin, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'Student not found' });
  user.isActive = user.isActive === false ? true : false;
  await user.save();
  res.json({ message: user.isActive === false ? 'Account deactivated' : 'Account reactivated', isActive: user.isActive });
}));

// DELETE student (admin)
router.delete('/:id', protect, isAdmin, asyncHandler(async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  await Student.findOneAndDelete({ userId: req.params.id });
  res.json({ message: 'Student removed' });
}));

module.exports = router;
