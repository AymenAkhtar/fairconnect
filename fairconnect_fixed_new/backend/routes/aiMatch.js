const express = require('express');
const router  = express.Router();
const { protect, isStudent } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { Student, JobPosting, Application } = require('../models');

router.post('/', protect, isStudent, asyncHandler(async (req, res) => {
  // 1. Get student profile
  const profile = await Student.findOne({ userId: req.user._id });

  if (!profile || !profile.skills || profile.skills.length === 0) {
    return res.status(400).json({
      message: 'Please add skills to your profile first before using AI Job Matching.'
    });
  }

  // 2. Get all active jobs
  const jobs = await JobPosting.find({ isActive: true })
    .populate('companyId', 'name')
    .populate('fairId', 'title date')
    .lean();

  if (jobs.length === 0) {
    return res.status(404).json({ message: 'No active jobs available right now.' });
  }

  // 3. Get already-applied job IDs
  const applications = await Application.find({ studentId: req.user._id }).select('jobId').lean();
  const appliedJobIds = new Set(applications.map(a => a.jobId.toString()));

  // 4. Build prompt
  const studentInfo = {
    name:           req.user.name,
    department:     profile.department     || 'Not specified',
    gpa:            profile.gpa            || 'Not specified',
    graduationYear: profile.graduationYear || 'Not specified',
    skills:         profile.skills,
    bio:            profile.bio            || '',
  };

  const jobsInfo = jobs.map(j => ({
    id:          j._id.toString(),
    title:       j.title,
    company:     j.companyId?.name || 'Unknown',
    type:        j.type,
    location:    j.location || '',
    salary:      j.salary   || '',
    description: j.description || '',
    tags:        j.tags || [],
    fairTitle:   j.fairId?.title || '',
    alreadyApplied: appliedJobIds.has(j._id.toString()),
  }));

  const prompt = `You are an expert career counselor AI for a university job fair platform.

STUDENT PROFILE:
- Name: ${studentInfo.name}
- Department: ${studentInfo.department}
- GPA: ${studentInfo.gpa}
- Graduation Year: ${studentInfo.graduationYear}
- Skills: ${studentInfo.skills.join(', ')}
- Bio: ${studentInfo.bio}

AVAILABLE JOBS (${jobsInfo.length} total):
${JSON.stringify(jobsInfo, null, 2)}

TASK:
Analyze the student's skills, department, and background, then rank ALL jobs by how well they match.
For each job provide:
1. A match score from 0-100
2. A brief 1-sentence reason why it matches or doesn't
3. Highlight which specific student skills match the job

Return ONLY a valid JSON array (no markdown, no explanation outside JSON) in this exact format:
[
  {
    "jobId": "...",
    "matchScore": 85,
    "matchLevel": "Excellent",
    "reason": "Your Python and ML skills align perfectly with this role.",
    "matchedSkills": ["Python", "Machine Learning"],
    "tip": "Mention your GPA and relevant projects in your cover letter."
  }
]

matchLevel must be one of: "Excellent" (80-100), "Good" (60-79), "Fair" (40-59), "Low" (0-39).
Sort results from highest to lowest matchScore.
Only include top 8 jobs maximum.`;

  // 5. Call OpenRouter API (free)
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:5173',
      'X-Title': 'FairConnect',
    },
    body: JSON.stringify({
      model:      'openrouter/free',
      max_tokens: 2000,
      messages:   [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error('OpenRouter API error:', err);
    return res.status(502).json({ message: 'AI service temporarily unavailable. Please try again.' });
  }

  const aiData  = await response.json();
  const rawText = aiData.choices?.[0]?.message?.content || '';

  // 6. Parse AI JSON response
  let matches = [];
  try {
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    matches = JSON.parse(cleaned);
  } catch {
    console.error('Failed to parse AI response:', rawText);
    return res.status(500).json({ message: 'Could not parse AI recommendations. Please try again.' });
  }

  // 7. Enrich matches with full job data
  const jobMap = Object.fromEntries(jobs.map(j => [j._id.toString(), j]));
  const enriched = matches
    .map(m => {
      const job = jobMap[m.jobId];
      if (!job) return null;
      return {
        ...m,
        job: {
          _id:         job._id,
          title:       job.title,
          type:        job.type,
          location:    job.location,
          salary:      job.salary,
          description: job.description,
          tags:        job.tags,
          companyId:   job.companyId,
          fairId:      job.fairId,
        },
        alreadyApplied: appliedJobIds.has(job._id.toString()),
      };
    })
    .filter(Boolean);

  res.json({
    studentName: req.user.name,
    skillsUsed:  studentInfo.skills,
    matches:     enriched,
    generatedAt: new Date().toISOString(),
  });
}));

module.exports = router;
