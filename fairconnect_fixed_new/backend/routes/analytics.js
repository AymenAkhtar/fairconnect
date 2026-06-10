const express = require('express');
const router  = express.Router();
const { User, Application, JobFairEvent, JobPosting, Review } = require('../models');
const { protect, isAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// GET dashboard analytics (admin)
router.get('/dashboard', protect, isAdmin, asyncHandler(async (req, res) => {
  const [totalStudents, totalCompanies, activeFairs, totalApplications] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'company', isApproved: true }),
    JobFairEvent.countDocuments({ status: { $in: ['active', 'upcoming'] } }),
    Application.countDocuments(),
  ]);

  const statusCounts = await Application.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  const statusMap = {};
  statusCounts.forEach(s => { statusMap[s._id] = s.count; });

  const recentApps = await Application.find()
    .populate('studentId', 'name email')
    .populate({ path: 'jobId', populate: { path: 'companyId', select: 'name' } })
    .populate('fairId', 'title')
    .sort({ appliedAt: -1 })
    .limit(10);

  res.json({
    totalStudents,
    totalCompanies,
    activeFairs,
    totalApplications,
    statusBreakdown: statusMap,
    recentApplications: recentApps,
  });
}));

// GET placement analytics
router.get('/placement', protect, isAdmin, asyncHandler(async (req, res) => {
  const total  = await Application.countDocuments();
  const hired  = await Application.countDocuments({ status: 'hired' });
  const placementRate = total > 0 ? ((hired / total) * 100).toFixed(1) : 0;

  const avgAppsPerStudent = await Application.aggregate([
    { $group: { _id: '$studentId', count: { $sum: 1 } } },
    { $group: { _id: null, avg: { $avg: '$count' } } },
  ]);

  res.json({
    placementRate,
    avgAppsPerStudent: avgAppsPerStudent[0]?.avg?.toFixed(1) || 0,
    totalCompanies: await User.countDocuments({ role: 'company', isApproved: true }),
  });
}));

module.exports = router;
