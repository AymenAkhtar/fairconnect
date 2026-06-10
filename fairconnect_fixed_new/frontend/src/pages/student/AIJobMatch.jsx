import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useDispatch } from 'react-redux'
import { applyToJob } from '../../store/slices/applicationsSlice'
import api from '../../api/axios'

const LEVEL_COLOR = {
  Excellent: { bg: '#E1F5EE', color: '#0F6E56', border: '#5DCAA5' },
  Good:      { bg: '#E6F1FB', color: '#0C447C', border: '#85B7EB' },
  Fair:      { bg: '#FAEEDA', color: '#633806', border: '#E9A94E' },
  Low:       { bg: '#FCEBEB', color: '#A32D2D', border: '#F09595' },
}
const LEVEL_ICON = { Excellent: '🌟', Good: '✅', Fair: '🔶', Low: '📉' }

function MatchCard({ match, onApply, applying }) {
  const [expanded, setExpanded] = useState(false)
  const lvl    = match.matchLevel || 'Fair'
  const colors = LEVEL_COLOR[lvl] || LEVEL_COLOR.Fair

  return (
    <div style={{
      background: 'white', border: `1.5px solid ${colors.border}`,
      borderRadius: 12, padding: 16, marginBottom: 10,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/* Score Circle */}
        <div style={{
          minWidth: 54, height: 54, borderRadius: '50%',
          background: colors.bg, border: `2px solid ${colors.border}`,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: colors.color, lineHeight: 1 }}>
            {match.matchScore}
          </div>
          <div style={{ fontSize: 9, color: colors.color, fontWeight: 600 }}>/ 100</div>
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 3 }}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>{match.job.title}</span>
            <span style={{
              fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
              background: colors.bg, color: colors.color,
            }}>
              {LEVEL_ICON[lvl]} {lvl} Match
            </span>
            {match.alreadyApplied && (
              <span style={{ fontSize: 10, background: '#E1F5EE', color: '#0F6E56', padding: '2px 8px', borderRadius: 20, fontWeight: 600 }}>
                ✓ Applied
              </span>
            )}
          </div>

          <div style={{ fontSize: 11, color: 'var(--hint)', marginBottom: 6 }}>
            🏢 {match.job.companyId?.name || '—'} · 📍 {match.job.location || '—'} · 💼 {match.job.type}
            {match.job.salary && ` · 💰 ${match.job.salary}`}
          </div>

          <div style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic', marginBottom: 8 }}>
            "{match.reason}"
          </div>

          {match.matchedSkills?.length > 0 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--hint)' }}>Matched:</span>
              {match.matchedSkills.map(sk => (
                <span key={sk} style={{
                  fontSize: 10, padding: '2px 8px', borderRadius: 20,
                  background: '#E6F1FB', color: '#0C447C', fontWeight: 500,
                }}>{sk}</span>
              ))}
            </div>
          )}

          {match.job.tags?.length > 0 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {match.job.tags.slice(0, 5).map(t => (
                <span key={t} className="tag-chip">{t}</span>
              ))}
            </div>
          )}
        </div>

        <button
          className={`btn ${match.alreadyApplied ? 'btn-ghost' : 'btn-primary'}`}
          style={{ flexShrink: 0, alignSelf: 'flex-start', minWidth: 90 }}
          onClick={() => !match.alreadyApplied && onApply(match.job)}
          disabled={match.alreadyApplied || applying === match.job._id}
        >
          {match.alreadyApplied ? '✓ Applied' : applying === match.job._id ? '…' : 'Apply'}
        </button>
      </div>

      {match.tip && (
        <div style={{ marginTop: 8, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
          <button
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand)', fontSize: 11, fontFamily: 'var(--font)', padding: 0 }}
            onClick={() => setExpanded(p => !p)}
          >
            💡 {expanded ? 'Hide' : 'Show'} AI Tip
          </button>
          {expanded && (
            <div style={{ marginTop: 6, fontSize: 12, color: '#0F6E56', background: '#E1F5EE', padding: '8px 12px', borderRadius: 8 }}>
              {match.tip}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function AIJobMatch() {
  const dispatch = useDispatch()
  const user     = useSelector(s => s.auth.user)

  const [result,   setResult]   = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [applying, setApplying] = useState(null)
  const [applyMsg, setApplyMsg] = useState('')

  const runMatch = async () => {
    setLoading(true)
    setError('')
    setResult(null)

    try {
      // Step 1: Fetch student profile + jobs + applications from our backend
      const [profileRes, jobsRes, appsRes] = await Promise.all([
        api.get('/students/profile'),
        api.get('/jobs'),
        api.get('/applications/me').catch(() => ({ data: [] })),
      ])

      const profile  = profileRes.data.profile
      const userName = profileRes.data.user?.name || user?.name || ''
      const jobs     = jobsRes.data || []
      const apps     = appsRes.data || []

      if (!profile?.skills || profile.skills.length === 0) {
        setError('Please add skills to your profile first before using AI Job Matching. Go to My Profile → Edit.')
        setLoading(false)
        return
      }

      if (jobs.length === 0) {
        setError('No active jobs available right now. Check back later.')
        setLoading(false)
        return
      }

      const appliedJobIds = new Set(apps.map(a => a.jobId?._id || a.jobId?.toString?.() || a.jobId))

      const studentInfo = {
        name:           userName,
        department:     profile.department     || 'Not specified',
        gpa:            profile.gpa            || 'Not specified',
        graduationYear: profile.graduationYear || 'Not specified',
        skills:         profile.skills,
        bio:            profile.bio            || '',
      }

      const jobsInfo = jobs.map(j => ({
        id:          j._id?.toString(),
        title:       j.title,
        company:     j.companyId?.name || 'Unknown',
        type:        j.type,
        location:    j.location  || '',
        salary:      j.salary    || '',
        description: j.description || '',
        tags:        j.tags      || [],
      }))

      const prompt = `You are an expert career counselor AI for a university job fair platform called FairConnect.

STUDENT PROFILE:
- Name: ${studentInfo.name}
- Department: ${studentInfo.department}
- GPA: ${studentInfo.gpa}
- Graduation Year: ${studentInfo.graduationYear}
- Skills: ${studentInfo.skills.join(', ')}
- Bio: ${studentInfo.bio}

AVAILABLE JOBS (${jobsInfo.length} total):
${JSON.stringify(jobsInfo, null, 2)}

TASK: Analyze the student's profile and rank the TOP 8 most suitable jobs.

Return ONLY valid JSON (no markdown, no explanation) in this exact format:
[
  {
    "jobId": "the job id string",
    "matchScore": 85,
    "matchLevel": "Excellent",
    "reason": "One sentence why this matches the student.",
    "matchedSkills": ["Skill1", "Skill2"],
    "tip": "One specific tip for applying to this job."
  }
]

Rules:
- matchLevel must be exactly one of: "Excellent" (80-100), "Good" (60-79), "Fair" (40-59), "Low" (0-39)
- Sort by matchScore descending
- Max 8 results
- Only include jobs from the provided list using their exact id`

      // Step 2: Call Anthropic API directly from frontend
      const aiResponse = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model:      'claude-sonnet-4-20250514',
          max_tokens: 2000,
          messages:   [{ role: 'user', content: prompt }],
        }),
      })

      if (!aiResponse.ok) {
        const errText = await aiResponse.text()
        console.error('Anthropic error:', errText)
        throw new Error('AI service error: ' + aiResponse.status)
      }

      const aiData  = await aiResponse.json()
      const rawText = aiData.content?.[0]?.text || ''

      // Step 3: Parse JSON
      let matches = []
      try {
        const cleaned = rawText.replace(/```json|```/g, '').trim()
        matches = JSON.parse(cleaned)
      } catch {
        console.error('Parse error, raw:', rawText)
        throw new Error('Could not read AI response. Please try again.')
      }

      // Step 4: Enrich with full job data
      const jobMap = {}
      jobs.forEach(j => { jobMap[j._id?.toString()] = j })

      const enriched = matches
        .map(m => {
          const job = jobMap[m.jobId]
          if (!job) return null
          return {
            ...m,
            job,
            alreadyApplied: appliedJobIds.has(job._id?.toString()),
          }
        })
        .filter(Boolean)

      setResult({
        studentName: userName,
        skillsUsed:  profile.skills,
        matches:     enriched,
        generatedAt: new Date().toISOString(),
      })

    } catch (err) {
      console.error('AI Match error:', err)
      setError(err.message || 'AI matching failed. Please try again.')
    }

    setLoading(false)
  }

  const handleApply = async (job) => {
    if (applying) return
    setApplying(job._id)
    const res = await dispatch(applyToJob({ jobId: job._id, fairId: job.fairId?._id || job.fairId }))
    setApplying(null)
    if (applyToJob.fulfilled.match(res)) {
      setApplyMsg(`✅ Applied to "${job.title}"!`)
      setResult(prev => ({
        ...prev,
        matches: prev.matches.map(m =>
          m.job._id === job._id ? { ...m, alreadyApplied: true } : m
        ),
      }))
    } else {
      setApplyMsg(res.payload || 'Could not apply. You may have already applied.')
    }
    setTimeout(() => setApplyMsg(''), 4000)
  }

  const excellentCount = result?.matches.filter(m => m.matchLevel === 'Excellent').length || 0
  const goodCount      = result?.matches.filter(m => m.matchLevel === 'Good').length || 0

  return (
    <>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1D9E75 0%, #0F6E56 100%)',
        borderRadius: 12, padding: '20px 24px', marginBottom: 18, color: 'white',
      }}>
        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
          🤖 AI Job Matching
        </div>
        <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 16, lineHeight: 1.6 }}>
          Our AI analyzes your skills and profile to rank all available jobs by how well they match you.
          Get personalized recommendations with match scores and career tips.
        </div>
        <button
          className="btn"
          style={{ background: 'white', color: '#0F6E56', border: 'none', fontWeight: 600, fontSize: 13, padding: '9px 20px' }}
          onClick={runMatch}
          disabled={loading}
        >
          {loading ? '⏳ Analyzing your profile…' : result ? '🔄 Re-run Matching' : '✨ Find My Best Jobs'}
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{
          background: 'white', border: '1px solid var(--border)', borderRadius: 12,
          padding: 32, textAlign: 'center',
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🧠</div>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6, color: 'var(--brand)' }}>
            AI is analyzing your profile…
          </div>
          <div style={{ fontSize: 12, color: 'var(--hint)', lineHeight: 1.9 }}>
            Comparing your skills with all available jobs<br />
            Calculating match scores &amp; generating tips<br />
            This usually takes 5–10 seconds
          </div>
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 6 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 8, height: 8, borderRadius: '50%', background: 'var(--brand)',
                animation: `pulse 1.2s ease-in-out ${i * 0.3}s infinite`,
              }} />
            ))}
          </div>
          <style>{`@keyframes pulse{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1.2)}}`}</style>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="alert alert-error">
          ⚠️ {error}
          {error.includes('skills') && (
            <span
              style={{ color: 'var(--red)', marginLeft: 8, fontWeight: 600, fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}
              onClick={() => window.location.href = '/student/profile'}
            >
              → Go to My Profile
            </span>
          )}
        </div>
      )}

      {/* Apply message */}
      {applyMsg && (
        <div className={`alert ${applyMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>
          {applyMsg}
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ fontSize: 13, color: 'var(--muted)', flex: 1 }}>
              Found <strong style={{ color: 'var(--text)' }}>{result.matches.length}</strong> matches for your skills:{' '}
              {result.skillsUsed.slice(0, 5).map(s => (
                <span key={s} style={{ fontSize: 11, background: '#E6F1FB', color: '#0C447C', padding: '2px 7px', borderRadius: 20, marginLeft: 4 }}>{s}</span>
              ))}
              {result.skillsUsed.length > 5 && <span style={{ fontSize: 11, color: 'var(--hint)', marginLeft: 4 }}>+{result.skillsUsed.length - 5} more</span>}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {excellentCount > 0 && <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: '#E1F5EE', color: '#0F6E56', fontWeight: 600 }}>🌟 {excellentCount} Excellent</span>}
              {goodCount > 0      && <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: '#E6F1FB', color: '#0C447C', fontWeight: 600 }}>✅ {goodCount} Good</span>}
            </div>
          </div>

          {result.matches.map((match, i) => (
            <MatchCard key={match.jobId || i} match={match} onApply={handleApply} applying={applying} />
          ))}

          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--hint)', marginTop: 12 }}>
            Generated at {new Date(result.generatedAt).toLocaleTimeString('en-PK')} · Click "Re-run Matching" to refresh
          </div>
        </>
      )}

      {/* First time empty */}
      {!result && !loading && !error && (
        <div className="empty-state">
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎯</div>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Ready to find your perfect job?</div>
          <div style={{ fontSize: 12, color: 'var(--hint)', lineHeight: 1.7, maxWidth: 320 }}>
            Make sure your profile has <strong>skills listed</strong>, then click <strong>"Find My Best Jobs"</strong> above.
            AI will rank all jobs by how well they match your profile.
          </div>
        </div>
      )}
    </>
  )
}
