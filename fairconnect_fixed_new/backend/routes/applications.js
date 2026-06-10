const express = require('express');
const posthog = require('../config/posthog');
const router  = express.Router();
const { Application, JobPosting, Interview } = require('../models');
const { protect, isStudent, isCompany, isAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// POST apply for job (student)
router.post('/', protect, isStudent, asyncHandler(async (req, res) => {
  const { jobId, fairId, coverNote } = req.body;

  const existing = await Application.findOne({ studentId: req.user._id, jobId });
  if (existing) return res.status(400).json({ message: 'Already applied for this job' });

  const app = await Application.create({ studentId: req.user._id, jobId, fairId, coverNote });
  posthog.capture(req.user._id.toString(), 'job_applied', { jobId, fairId });
  res.status(201).json(app);
}));

// GET student's own applications
router.get('/me', protect, isStudent, asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { studentId: req.user._id };
  if (status) filter.status = status;

  const apps = await Application.find(filter)
    .populate({ path: 'jobId', populate: { path: 'companyId', select: 'name' } })
    .populate('fairId', 'title date')
    .sort({ appliedAt: -1 });

  res.json(apps);
}));

// GET all applications for a company's jobs
router.get('/company', protect, isCompany, asyncHandler(async (req, res) => {
  const { status, jobId } = req.query;

  const jobs = await JobPosting.find({ companyId: req.user._id }).select('_id');
  const jobIds = jobs.map(j => j._id);

  const filter = { jobId: { $in: jobIds } };
  if (status) filter.status = status;
  if (jobId)  filter.jobId  = jobId;

  const apps = await Application.find(filter)
    .populate('studentId', 'name email')
    .populate('jobId', 'title type')
    .populate('fairId', 'title')
    .sort({ appliedAt: -1 });

  res.json(apps);
}));

// GET all applications (admin)
router.get('/all', protect, isAdmin, asyncHandler(async (req, res) => {
  const { status, fairId } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (fairId) filter.fairId = fairId;

  const apps = await Application.find(filter)
    .populate('studentId', 'name email')
    .populate({ path: 'jobId', populate: { path: 'companyId', select: 'name' } })
    .populate('fairId', 'title')
    .sort({ appliedAt: -1 });

  res.json(apps);
}));

// GET single application
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const app = await Application.findById(req.params.id)
    .populate('studentId', 'name email')
    .populate({ path: 'jobId', populate: { path: 'companyId', select: 'name' } })
    .populate('fairId', 'title date venue');

  if (!app) return res.status(404).json({ message: 'Application not found' });
  res.json(app);
}));

// PUT update application status (company or admin)
router.put('/:id/status', protect, asyncHandler(async (req, res) => {
  if (!['company', 'admin'].includes(req.user.role)) return res.status(403).json({ message: 'Forbidden' });

  const { status } = req.body;
  const validStatuses = ['pending', 'shortlisted', 'rejected', 'hired'];
  if (!validStatuses.includes(status)) return res.status(400).json({ message: 'Invalid status' });

  const app = await Application.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!app) return res.status(404).json({ message: 'Application not found' });
  res.json(app);
}));

// POST schedule interview
router.post('/:id/interview', protect, asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id).populate('jobId');
  if (!application) return res.status(404).json({ message: 'Application not found' });

  const interview = await Interview.create({
    applicationId: application._id,
    studentId:     application.studentId,
    companyId:     application.jobId.companyId,
    fairId:        application.fairId,
    ...req.body,
  });

  res.status(201).json(interview);
}));

module.exports = router;
