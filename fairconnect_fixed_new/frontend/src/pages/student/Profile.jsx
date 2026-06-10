import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../../api/axios'

const CURRENT_YEAR = new Date().getFullYear()

function validate(form) {
  const e = {}
  if (!form.name?.trim())               e.name = 'Full name is required'
  else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'

  if (form.phone && !/^[\+\d\s\-]{7,15}$/.test(form.phone)) e.phone = 'Enter a valid phone number (e.g. +92-321-1234567)'

  if (form.gpa) {
    const g = parseFloat(form.gpa)
    if (isNaN(g) || g < 0 || g > 4) e.gpa = 'GPA must be between 0.0 and 4.0'
  }

  if (form.graduationYear) {
    const yr = parseInt(form.graduationYear)
    if (isNaN(yr) || yr < 2020 || yr > 2035) e.graduationYear = 'Enter a valid graduation year (2020–2035)'
  }

  if (form.rollNumber && !/^\d{2}[a-zA-Z]-\d{4}$/.test(form.rollNumber)) {
    e.rollNumber = 'Format: 22i-2715'
  }

  return e
}

export default function Profile() {
  const user = useSelector(s => s.auth.user)
  const [profile, setProfile]   = useState(null)
  const [appStats, setAppStats] = useState({ total:0, shortlisted:0, hired:0 })
  const [editing, setEditing]   = useState(false)
  const [form, setForm]         = useState({})
  const [errors, setErrors]     = useState({})
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [saved, setSaved]       = useState(false)
  const [saveError, setSaveError] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [uploadMsg, setUploadMsg]   = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/students/profile'),
      api.get('/applications/me'),
    ]).then(([pRes, aRes]) => {
      setProfile(pRes.data.profile)
      setForm({
        name:           pRes.data.user?.name || '',
        phone:          pRes.data.profile?.phone || '',
        gpa:            pRes.data.profile?.gpa || '',
        department:     pRes.data.profile?.department || '',
        graduationYear: pRes.data.profile?.graduationYear || '',
        location:       pRes.data.profile?.location || '',
        bio:            pRes.data.profile?.bio || '',
        skills:         (pRes.data.profile?.skills || []).join(', '),
        rollNumber:     pRes.data.profile?.rollNumber || '',
      })
      const apps = aRes.data
      setAppStats({ total:apps.length, shortlisted:apps.filter(a=>a.status==='shortlisted').length, hired:apps.filter(a=>a.status==='hired').length })
      setLoading(false)
    }).catch(err => {
      setSaveError('Could not load profile. Please refresh.')
      setLoading(false)
    })
  }, [])

  const handleChange = e => {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    setErrors(p => ({ ...p, [name]: '' }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaveError('')
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k,v]) => {
        if (k === 'skills') fd.append('skills', JSON.stringify(v.split(',').map(s=>s.trim()).filter(Boolean)))
        else if (v !== '' && v !== undefined) fd.append(k, v)
      })
      if (resumeFile) fd.append('resume', resumeFile)

      const { data } = await api.put('/students/profile', fd, { headers:{'Content-Type':'multipart/form-data'} })
      setProfile(data)
      setEditing(false)
      setResumeFile(null)
      setUploadMsg('')
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to save profile. Please try again.')
    }
    setSaving(false)
  }

  const handleFileChange = e => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5*1024*1024) { setUploadMsg('❌ File too large (max 5MB)'); return }
    const ext = '.'+file.name.split('.').pop().toLowerCase()
    if (!['.pdf','.doc','.docx'].includes(ext)) { setUploadMsg('❌ Only PDF, DOC, DOCX allowed'); return }
    setResumeFile(file)
    setUploadMsg(`✅ "${file.name}" ready to upload`)
  }

  if (loading) return <div className="empty-state">Loading profile…</div>

  const initials = user?.name?.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()

  return (
    <div className="profile-grid">
      {/* Left */}
      <div>
        <div className="profile-card">
          <div className="profile-avatar">{initials}</div>
          <div style={{ fontSize:16, fontWeight:700 }}>{user?.name}</div>
          <div style={{ fontSize:12, color:'var(--hint)', margin:'3px 0 13px' }}>
            {profile?.rollNumber||'—'} · {profile?.department||'N/A'} · FAST NUCES
          </div>
          <button className="btn btn-ghost" style={{ width:'100%' }} onClick={()=>{ setEditing(!editing); setSaveError(''); setErrors({}) }}>
            {editing ? '✕ Cancel' : '✏️ Edit Profile'}
          </button>
          <div className="profile-stats">
            <div><strong>{appStats.total}</strong><span>Applied</span></div>
            <div><strong>{appStats.shortlisted}</strong><span>Shortlisted</span></div>
            <div><strong>{appStats.hired}</strong><span>Hired</span></div>
          </div>
        </div>

        {/* Resume */}
        <div className="card" style={{ marginTop:12 }}>
          <div className="card-title">📄 Resume</div>
          {profile?.resume
            ? <div style={{ background:'var(--brand-l)', borderRadius:8, padding:10, marginBottom:8 }}>
                <div style={{ fontSize:12, color:'#0F6E56', fontWeight:500 }}>✅ Resume uploaded</div>
                <div style={{ fontSize:10, color:'var(--hint)', marginTop:2, wordBreak:'break-all' }}>{profile.resume}</div>
              </div>
            : <div style={{ background:'#F7FAF9', borderRadius:8, padding:10, textAlign:'center', fontSize:12, color:'var(--hint)', marginBottom:8 }}>No resume uploaded yet</div>
          }
          <label style={{ display:'block', padding:'8px 12px', background:'var(--blue-l)', color:'var(--blue)', borderRadius:7, fontSize:12, fontWeight:500, cursor:'pointer', textAlign:'center', border:'1px solid #85B7EB' }}>
            📎 Upload Resume (PDF/DOC, max 5MB)
            <input type="file" accept=".pdf,.doc,.docx" onChange={handleFileChange} style={{ display:'none' }} />
          </label>
          {uploadMsg && <div style={{ fontSize:11, marginTop:6, color:uploadMsg.startsWith('✅')?'var(--brand)':'var(--red)' }}>{uploadMsg}</div>}
          {resumeFile && !editing && (
            <button className="btn btn-primary" style={{ width:'100%', marginTop:8 }} onClick={handleSave}>Upload Now</button>
          )}
        </div>
      </div>

      {/* Right */}
      <div>
        {saved && <div className="alert alert-success" style={{ marginBottom:12 }}>✅ Profile saved!</div>}
        {saveError && <div className="alert alert-error" style={{ marginBottom:12 }}>{saveError}</div>}

        {editing ? (
          <div className="card">
            <div className="card-title">Edit Profile</div>
            <form onSubmit={handleSave}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                {/* Name */}
                <div className="form-group" style={{ margin:0, gridColumn:'1/-1' }}>
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" name="name" value={form.name} onChange={handleChange}
                    placeholder="Amna Malik" style={{ borderColor:errors.name?'var(--red)':'' }} />
                  {errors.name && <div className="error-text">{errors.name}</div>}
                </div>

                {/* Email - readonly */}
                <div className="form-group" style={{ margin:0, gridColumn:'1/-1' }}>
                  <label className="form-label">Email (cannot be changed)</label>
                  <input className="form-input" value={user?.email} readOnly
                    style={{ background:'#F7FAF9', color:'var(--hint)', cursor:'not-allowed' }} />
                </div>

                {/* Roll Number */}
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Roll Number</label>
                  <input className="form-input" name="rollNumber" value={form.rollNumber} onChange={handleChange}
                    placeholder="22i-2715" style={{ borderColor:errors.rollNumber?'var(--red)':'' }} />
                  {errors.rollNumber && <div className="error-text">{errors.rollNumber}</div>}
                </div>

                {/* Phone */}
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Phone</label>
                  <input className="form-input" name="phone" value={form.phone} onChange={handleChange}
                    placeholder="+92-321-1234567" style={{ borderColor:errors.phone?'var(--red)':'' }} />
                  {errors.phone && <div className="error-text">{errors.phone}</div>}
                </div>

                {/* GPA */}
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">GPA (0.0 – 4.0)</label>
                  <input className="form-input" type="number" name="gpa" value={form.gpa} onChange={handleChange}
                    placeholder="3.62" min="0" max="4" step="0.01" style={{ borderColor:errors.gpa?'var(--red)':'' }} />
                  {errors.gpa && <div className="error-text">{errors.gpa}</div>}
                </div>

                {/* Graduation Year */}
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Graduation Year</label>
                  <input className="form-input" type="number" name="graduationYear" value={form.graduationYear} onChange={handleChange}
                    placeholder="2026" min="2020" max="2035" style={{ borderColor:errors.graduationYear?'var(--red)':'' }} />
                  {errors.graduationYear && <div className="error-text">{errors.graduationYear}</div>}
                </div>
              </div>

              {/* Department */}
              <div className="form-group" style={{ marginTop:12 }}>
                <label className="form-label">Department</label>
                <select className="form-input form-select" name="department" value={form.department} onChange={handleChange}>
                  <option value="">Select Department</option>
                  {['Software Engineering','Computer Science','Data Science','Cyber Security','AI & ML'].map(d=><option key={d}>{d}</option>)}
                </select>
              </div>

              {/* Location */}
              <div className="form-group">
                <label className="form-label">Location</label>
                <select className="form-input form-select" name="location" value={form.location} onChange={handleChange}>
                  <option value="">Select City</option>
                  {['Islamabad','Lahore','Rawalpindi','Karachi','Peshawar','Faisalabad','Multan','Quetta'].map(c=><option key={c}>{c}</option>)}
                </select>
              </div>

              {/* Skills */}
              <div className="form-group">
                <label className="form-label">Skills <span style={{ color:'var(--hint)',fontWeight:400 }}>(comma-separated)</span></label>
                <input className="form-input" name="skills" value={form.skills} onChange={handleChange}
                  placeholder="React.js, Node.js, Python, MongoDB…" />
                <div style={{ fontSize:11, color:'var(--hint)', marginTop:3 }}>Separate skills with commas</div>
              </div>

              {/* Bio */}
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-input" name="bio" rows={3} value={form.bio} onChange={handleChange}
                  placeholder="Tell recruiters about yourself (max 300 chars)…"
                  maxLength={300} style={{ resize:'vertical' }} />
                <div style={{ fontSize:11, color:'var(--hint)', marginTop:3, textAlign:'right' }}>{form.bio?.length||0}/300</div>
              </div>

              <div style={{ display:'flex', gap:8 }}>
                <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={()=>{ setEditing(false); setErrors({}); setSaveError('') }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={saving}>
                  {saving ? 'Saving…' : '💾 Save Changes'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            <div className="card" style={{ marginBottom:12 }}>
              <div className="card-title">Personal Information</div>
              <table style={{ width:'100%', fontSize:13 }}>
                <tbody>
                  {[
                    ['Email',       user?.email],
                    ['Phone',       profile?.phone||'—'],
                    ['GPA',         profile?.gpa?`${profile.gpa} / 4.0`:'—'],
                    ['Graduation',  profile?.graduationYear||'—'],
                    ['Location',    profile?.location||'—'],
                    ['Department',  profile?.department||'—'],
                    ['Roll No.',    profile?.rollNumber||'—'],
                  ].map(([k,v]) => (
                    <tr key={k}>
                      <td style={{ color:'var(--hint)', padding:'7px 0', width:'40%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                      <td style={{ fontWeight:500, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {profile?.bio && <div style={{ marginTop:12, fontSize:13, color:'var(--muted)', lineHeight:1.7 }}>{profile.bio}</div>}
            </div>
            <div className="card">
              <div className="card-title">Skills</div>
              {profile?.skills?.length
                ? <div className="skills-wrap">{profile.skills.map(s=><span key={s} className="skill-tag">{s}</span>)}</div>
                : <div style={{ fontSize:12, color:'var(--hint)' }}>No skills. <button className="btn btn-sm btn-view" style={{ marginLeft:8 }} onClick={()=>setEditing(true)}>Add Skills</button></div>
              }
            </div>
          </>
        )}
      </div>
    </div>
  )
}
