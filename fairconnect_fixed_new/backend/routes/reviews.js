// ─── REVIEWS ──────────────────────────────────────────────────────────────────
const express = require('express');
const router  = express.Router();
const mongoose = require('mongoose');
const { Review } = require('../models');
const { protect, isStudent } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// POST submit review (student)
router.post('/', protect, isStudent, asyncHandler(async (req, res) => {
  const { companyId, jobId, rating, text } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be 1–5' });
  if (!companyId) return res.status(400).json({ message: 'Company is required' });

  const existing = await Review.findOne({ studentId: req.user._id, companyId });
  if (existing) return res.status(400).json({ message: 'You already reviewed this company' });

  // Only include jobId if it's a valid non-empty ObjectId
  const reviewData = { studentId: req.user._id, companyId, rating, text };
  if (jobId && mongoose.Types.ObjectId.isValid(jobId)) {
    reviewData.jobId = jobId;
  }

  const review = await Review.create(reviewData);
  res.status(201).json(review);
}));

// GET reviews for a company
router.get('/company/:id', asyncHandler(async (req, res) => {
  const reviews = await Review.find({ companyId: req.params.id })
    .populate('studentId', 'name')
    .populate('jobId', 'title')
    .sort({ createdAt: -1 });
  res.json(reviews);
}));

// GET reviews by student (own)
router.get('/me', protect, isStudent, asyncHandler(async (req, res) => {
  const reviews = await Review.find({ studentId: req.user._id })
    .populate('companyId', 'name')
    .populate('jobId', 'title')
    .sort({ createdAt: -1 });
  res.json(reviews);
}));

module.exports = router;
