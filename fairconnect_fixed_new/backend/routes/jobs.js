const express = require('express');
const router  = express.Router();
const { body, validationResult } = require('express-validator');
const { JobPosting, User } = require('../models');
const { protect, isCompany, isAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// GET all jobs (with filters)
router.get('/', asyncHandler(async (req, res) => {
  const { search, type, location, fairId, companyId } = req.query;
  const filter = { isActive: true };

  if (type)      filter.type     = type;
  if (location)  filter.location = { $regex: location, $options: 'i' };
  if (fairId)    filter.fairId   = fairId;
  if (companyId) filter.companyId = companyId;
  if (search)    filter.title    = { $regex: search, $options: 'i' };

  const jobs = await JobPosting.find(filter)
    .populate('companyId', 'name')
    .populate('fairId', 'title date')
    .sort({ createdAt: -1 });

  res.json(jobs);
}));

// GET company's own jobs — MUST be before /:id to avoid route conflict
router.get('/company/mine', protect, isCompany, asyncHandler(async (req, res) => {
  const jobs = await JobPosting.find({ companyId: req.user._id })
    .populate('fairId', 'title date')
    .sort({ createdAt: -1 });
  res.json(jobs);
}));

// POST create job (company only)
router.post('/', protect, isCompany, [
  body('title').notEmpty().withMessage('Job title required'),
  body('type').isIn(['Full-time', 'Part-time', 'Internship']),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const job = await JobPosting.create({ ...req.body, companyId: req.user._id });
  res.status(201).json(job);
}));

// PUT update job (company only, own jobs)
router.put('/:id', protect, isCompany, asyncHandler(async (req, res) => {
  const job = await JobPosting.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (job.companyId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Forbidden' });

  const updated = await JobPosting.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(updated);
}));

// DELETE job (company or admin)
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  const job = await JobPosting.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });

  const isOwner = job.companyId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

  await job.deleteOne();
  res.json({ message: 'Job deleted' });
}));

// GET job by id — MUST be after named routes like /company/mine
router.get('/:id', asyncHandler(async (req, res) => {
  const job = await JobPosting.findById(req.params.id)
    .populate('companyId', 'name')
    .populate('fairId', 'title date venue');
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.json(job);
}));

module.exports = router;
