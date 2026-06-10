const express = require('express');
const router  = express.Router();
const { body, validationResult } = require('express-validator');
const { JobFairEvent } = require('../models');
const { protect, isAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// GET all fairs (public)
router.get('/', asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (search) filter.title  = { $regex: search, $options: 'i' };

  const fairs = await JobFairEvent.find(filter).populate('createdBy', 'name').sort({ date: 1 });
  res.json(fairs);
}));

// GET single fair
router.get('/:id', asyncHandler(async (req, res) => {
  const fair = await JobFairEvent.findById(req.params.id).populate('createdBy', 'name');
  if (!fair) return res.status(404).json({ message: 'Fair not found' });
  res.json(fair);
}));

// POST create fair (admin only)
router.post('/', protect, isAdmin, [
  body('title').notEmpty(),
  body('date').isISO8601(),
  body('venue').notEmpty(),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const fair = await JobFairEvent.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json(fair);
}));

// PUT update fair (admin only)
router.put('/:id', protect, isAdmin, asyncHandler(async (req, res) => {
  const fair = await JobFairEvent.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!fair) return res.status(404).json({ message: 'Fair not found' });
  res.json(fair);
}));

// DELETE fair (admin only)
router.delete('/:id', protect, isAdmin, asyncHandler(async (req, res) => {
  const fair = await JobFairEvent.findByIdAndDelete(req.params.id);
  if (!fair) return res.status(404).json({ message: 'Fair not found' });
  res.json({ message: 'Fair deleted' });
}));

module.exports = router;
