const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ─── USER ────────────────────────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true },
  password:   { type: String, required: true },
  role:       { type: String, enum: ['admin', 'student', 'company'], default: 'student' },
  isApproved: { type: Boolean, default: false },
  isRejected: { type: Boolean, default: false },
  isActive:   { type: Boolean, default: true },
  googleId:   { type: String },
  createdAt:  { type: Date, default: Date.now },
});

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || this.password === 'GOOGLE_OAUTH_NO_PASSWORD') return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

UserSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

const User = mongoose.model('User', UserSchema);

// ─── STUDENT PROFILE ─────────────────────────────────────────────────────────
const StudentSchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  rollNumber:   { type: String, unique: true, sparse: true },
  department:   { type: String },
  gpa:          { type: Number },
  graduationYear: { type: Number },
  phone:        { type: String },
  location:     { type: String },
  resume:       { type: String },   // filename/path
  skills:       [{ type: String }],
  bio:          { type: String },
  updatedAt:    { type: Date, default: Date.now },
});

const Student = mongoose.model('Student', StudentSchema);

// ─── COMPANY PROFILE ─────────────────────────────────────────────────────────
const CompanySchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  industry:  { type: String },
  size:      { type: String },
  founded:   { type: String },
  website:   { type: String },
  phone:     { type: String },
  location:  { type: String },
  about:     { type: String },
  logo:      { type: String },
  updatedAt: { type: Date, default: Date.now },
});

const Company = mongoose.model('Company', CompanySchema);

// ─── JOB FAIR EVENT ──────────────────────────────────────────────────────────
const JobFairEventSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  date:        { type: Date, required: true },
  venue:       { type: String, required: true },
  description: { type: String },
  status:      { type: String, enum: ['upcoming', 'active', 'completed'], default: 'upcoming' },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt:   { type: Date, default: Date.now },
});

const JobFairEvent = mongoose.model('JobFairEvent', JobFairEventSchema);

// ─── JOB POSTING ─────────────────────────────────────────────────────────────
const JobPostingSchema = new mongoose.Schema({
  companyId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fairId:      { type: mongoose.Schema.Types.ObjectId, ref: 'JobFairEvent' },
  title:       { type: String, required: true },
  type:        { type: String, enum: ['Full-time', 'Part-time', 'Internship'], required: true },
  location:    { type: String },
  salary:      { type: String },
  description: { type: String },
  tags:        [{ type: String }],
  isActive:    { type: Boolean, default: true },
  createdAt:   { type: Date, default: Date.now },
});

const JobPosting = mongoose.model('JobPosting', JobPostingSchema);

// ─── APPLICATION ─────────────────────────────────────────────────────────────
const ApplicationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  jobId:     { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', required: true },
  fairId:    { type: mongoose.Schema.Types.ObjectId, ref: 'JobFairEvent' },
  status:    { type: String, enum: ['pending', 'shortlisted', 'rejected', 'hired'], default: 'pending' },
  coverNote: { type: String },
  appliedAt: { type: Date, default: Date.now },
});

ApplicationSchema.index({ studentId: 1, jobId: 1 }, { unique: true });
const Application = mongoose.model('Application', ApplicationSchema);

// ─── INTERVIEW ───────────────────────────────────────────────────────────────
const InterviewSchema = new mongoose.Schema({
  applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application' }, // optional for manual slots
  studentId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  companyId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  fairId:        { type: mongoose.Schema.Types.ObjectId, ref: 'JobFairEvent' },
  date:          { type: Date },
  time:          { type: String },
  venue:         { type: String },
  studentName:   { type: String },   // for manual (non-linked) slots
  role:          { type: String },   // position for manual slots
  status:        { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
  notes:         { type: String },
  createdAt:     { type: Date, default: Date.now },
});

const Interview = mongoose.model('Interview', InterviewSchema);

// ─── REVIEW ──────────────────────────────────────────────────────────────────
const ReviewSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  jobId:     { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting' },
  rating:    { type: Number, min: 1, max: 5, required: true },
  text:      { type: String },
  createdAt: { type: Date, default: Date.now },
});

const Review = mongoose.model('Review', ReviewSchema);

module.exports = { User, Student, Company, JobFairEvent, JobPosting, Application, Interview, Review };
