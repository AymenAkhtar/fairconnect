const express = require('express');
const router  = express.Router();
const { Interview } = require('../models');
const { protect, isStudent, isCompany } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// GET student's interviews
router.get('/me', protect, isStudent, asyncHandler(async (req, res) => {
  const interviews = await Interview.find({ studentId: req.user._id })
    .populate('companyId', 'name')
    .populate('applicationId')
    .populate('fairId', 'title date venue')
    .sort({ date: 1 });
  res.json(interviews);
}));

// GET company's interview slots
router.get('/company', protect, isCompany, asyncHandler(async (req, res) => {
  const interviews = await Interview.find({ companyId: req.user._id })
    .populate('studentId', 'name email')
    .populate('applicationId')
    .populate('fairId', 'title')
    .sort({ date: 1 });
  res.json(interviews);
}));

// GET available venue/booth options
router.get('/venues', protect, isCompany, asyncHandler(async (req, res) => {
  const venues = [
    'Booth 1', 'Booth 2', 'Booth 3', 'Booth 4', 'Booth 5',
    'Booth 6', 'Booth 7', 'Booth 8', 'Booth 9', 'Booth 10',
    'Hall A - Table 1', 'Hall A - Table 2', 'Hall A - Table 3',
    'Hall B - Table 1', 'Hall B - Table 2', 'Hall B - Table 3',
    'Conference Room 1', 'Conference Room 2', 'Meeting Room A',
    'Meeting Room B', 'Interview Suite 1', 'Interview Suite 2',
  ];
  res.json(venues);
}));

// POST create interview slot (company) - applicationId is optional for manual slots
router.post('/', protect, isCompany, asyncHandler(async (req, res) => {
  const { date, time, venue, studentName, role, applicationId, studentId, fairId } = req.body;

  // Validate required fields
  if (!date)  return res.status(400).json({ message: 'Date is required' });
  if (!time)  return res.status(400).json({ message: 'Time is required' });
  if (!venue) return res.status(400).json({ message: 'Venue / Booth is required' });

  // Past date validation
  const slotDate = new Date(date);
  const today    = new Date();
  today.setHours(0, 0, 0, 0);
  if (slotDate < today) {
    return res.status(400).json({ message: 'Interview date cannot be in the past' });
  }

  // If today, check that the time is not in the past
  const isToday = slotDate.toDateString() === new Date().toDateString();
  if (isToday && time) {
    const [hours, minutes] = time.split(':').map(Number);
    const slotTime = new Date();
    slotTime.setHours(hours, minutes, 0, 0);
    if (slotTime <= new Date()) {
      return res.status(400).json({ message: 'Interview time cannot be in the past. Please select a future time.' });
    }
  }

  const slotData = {
    companyId: req.user._id,
    date,
    time,
    venue,
    status: 'pending',
  };

  if (applicationId) slotData.applicationId = applicationId;
  if (studentId)     slotData.studentId     = studentId;
  if (fairId)        slotData.fairId        = fairId;
  if (studentName)   slotData.studentName   = studentName;
  if (role)          slotData.role          = role;

  const interview = await Interview.create(slotData);
  res.status(201).json(interview);
}));

// POST student schedules interview for their shortlisted application
router.post('/schedule', protect, asyncHandler(async (req, res) => {
  const { applicationId, preferredDate, preferredTime, notes } = req.body;
  const { Application, JobPosting } = require('../models');

  const application = await Application.findById(applicationId).populate('jobId');
  if (!application) return res.status(404).json({ message: 'Application not found' });
  if (application.studentId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not your application' });
  }

  const existing = await Interview.findOne({ applicationId });
  if (existing) return res.status(400).json({ message: 'Interview already scheduled' });

  const interview = await Interview.create({
    applicationId,
    studentId:  req.user._id,
    companyId:  application.jobId?.companyId,
    fairId:     application.fairId,
    date:       preferredDate,
    time:       preferredTime,
    venue:      'To be confirmed by company',
    status:     'pending',
    notes,
  });
  res.status(201).json(interview);
}));

// PUT update interview status
router.put('/:id', protect, asyncHandler(async (req, res) => {
  const interview = await Interview.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!interview) return res.status(404).json({ message: 'Interview not found' });
  res.json(interview);
}));

module.exports = router;
