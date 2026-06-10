import { useEffect, useState, useCallback } from 'react'
import { useSelector } from 'react-redux'
import api from '../../api/axios'

export default function CompanyProfile() {
  const user = useSelector(s => s.auth.user)
  const [profile, setProfile]     = useState(null)
  const [editing, setEditing]     = useState(false)
  const [form, setForm]           = useState({})
  const [saved, setSaved]         = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving]       = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [stats, setStats]         = useState({ jobs: 0, applicants: 0, rating: null })
  const [loadError, setLoadError] = useState('')

  const loadStats = useCallback(async () => {
    try {
      const [jobsRes, appsRes, reviewsRes] = await Promise.all([
        api.get('/jobs/company/mine').catch(() => ({ data: [] })),
        api.get('/applications/company').catch(() => ({ data: [] })),
        api.get(`/reviews/company/${user._id}`).catch(() => ({ data: [] })),
      ])
      const jobs    = jobsRes.data    || []
      const apps    = appsRes.data    || []
      const reviews = reviewsRes.data || []
      const avgRating = reviews.length
        ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
        : null
      setStats({ jobs: jobs.length, applicants: apps.length, rating: avgRating })
    } catch {}
  }, [user._id])

  useEffect(() => {
    // Load profile
    api.get(`/companies/${user._id}`)
      .then(({ data }) => {
        setProfile(data.profile)
        setForm({
          industry: data.profile?.industry || '',
          size:     data.profile?.size     || '',
          founded:  data.profile?.founded  || '',
          website:  data.profile?.website  || '',
          phone:    data.profile?.phone    || '',
          location: data.profile?.location || '',
          about:    data.profile?.about    || '',
        })
      })
      .catch(() => setLoadError('Could not load your profile. Please refresh.'))

    loadStats()
  }, [user._id, loadStats])

  const validateForm = () => {
    const e = {}
    if (form.website && form.website.trim() && !/^https?:\/\/.+/.test(form.website.trim()) && !form.website.includes('.')) {
      e.website = 'Enter a valid website URL (e.g. https://company.com)'
    }
    if (form.phone && form.phone.trim() && !/^[\d\s\+\-\(\)]{7,20}$/.test(form.phone.trim())) {
      e.phone = 'Enter a valid phone number (e.g. +92-42-0000000)'
    }
    if (form.founded && form.founded.trim() && !/^\d{4}$/.test(form.founded.trim())) {
      e.founded = 'Enter a 4-digit year (e.g. 2011)'
    }
    return e
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaveError('')
    setFormErrors({})
    const errs = validateForm()
    if (Object.keys(errs).length) { setFormErrors(errs); return }
    setSaving(true)
    try {
      // FIX: Send user._id as string — backend compares using .toString()
      const { data } = await api.put(`/companies/${user._id}`, form)
      setProfile(data)
      setEditing(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
      // Reload stats after save (job count etc.)
      await loadStats()
    } catch (err) {
      // Show clear error from backend
      const msg = err.response?.data?.message || 'Failed to save profile. Please try again.'
      setSaveError(msg)
    }
    setSaving(false)
  }

  const handleFieldChange = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setFormErrors(p => ({ ...p, [e.target.name]: '' }))
    setSaveError('')
  }

  const handleCancelEdit = () => {
    setEditing(false)
    setSaveError('')
    setFormErrors({})
    // Reset form to saved profile values
    setForm({
      industry: profile?.industry || '',
      size:     profile?.size     || '',
      founded:  profile?.founded  || '',
      website:  profile?.website  || '',
      phone:    profile?.phone    || '',
      location: profile?.location || '',
      about:    profile?.about    || '',
    })
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="profile-grid">
      <div>
        <div className="profile-card">
          <div className="profile-avatar" style={{ background: 'var(--blue-l)', color: 'var(--blue)', borderRadius: 12, fontSize: 22 }}>
            {initials}
          </div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{user?.name}</div>
          <div style={{ fontSize: 12, color: 'var(--hint)', margin: '3px 0 8px' }}>
            {profile?.industry || 'Industry not set'}{profile?.location ? ` · ${profile.location}` : ''}
          </div>
          <span className="pill pill-green">Approved</span>
          <div className="profile-stats">
            {/* FIX: stats.jobs now shows real count, refreshes after save */}
            <div><strong>{stats.jobs}</strong><span>Jobs Posted</span></div>
            <div><strong>{stats.applicants}</strong><span>Applicants</span></div>
            <div><strong>{stats.rating ? `${stats.rating}★` : '—'}</strong><span>Rating</span></div>
          </div>
        </div>
        <button
          className="btn btn-ghost"
          style={{ width: '100%', marginTop: 10 }}
          onClick={() => { setEditing(!editing); setSaveError(''); setFormErrors({}) }}
        >
          {editing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      <div>
        {loadError && <div className="alert alert-error" style={{ marginBottom: 12 }}>⚠️ {loadError}</div>}
        {saved     && <div className="alert alert-success" style={{ marginBottom: 12 }}>✅ Profile saved successfully!</div>}

        {editing ? (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="card-title">Edit Company Details</div>

            {saveError && (
              <div className="alert alert-error" style={{ marginBottom: 12 }}>
                ⚠️ {saveError}
              </div>
            )}

            <form onSubmit={handleSave} noValidate>
              {[
                ['Industry',     'industry', 'text', 'e.g. Software Development'],
                ['Company Size', 'size',     'text', 'e.g. 500–1000 employees'],
                ['Founded',      'founded',  'text', 'e.g. 2011'],
                ['Website',      'website',  'text', 'https://company.com'],
                ['Phone',        'phone',    'tel',  '+92-42-0000000'],
                ['Location',     'location', 'text', 'Lahore, Pakistan'],
              ].map(([label, name, type, ph]) => (
                <div className="form-group" key={name}>
                  <label className="form-label">{label}</label>
                  <input
                    className="form-input"
                    type={type}
                    name={name}
                    value={form[name] || ''}
                    placeholder={ph}
                    onChange={handleFieldChange}
                    style={{ borderColor: formErrors[name] ? 'var(--red)' : '' }}
                  />
                  {formErrors[name] && <div className="error-text">⚠️ {formErrors[name]}</div>}
                </div>
              ))}

              <div className="form-group">
                <label className="form-label">About</label>
                <textarea
                  className="form-input"
                  rows={4}
                  name="about"
                  value={form.about || ''}
                  onChange={handleFieldChange}
                  placeholder="Tell students about your company…"
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={handleCancelEdit}>Cancel</button>
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            <div className="card" style={{ marginBottom: 12 }}>
              <div className="card-title">Company Details</div>
              <table style={{ width: '100%', fontSize: 13 }}>
                <tbody>
                  {[
                    ['Industry',  profile?.industry  || '—'],
                    ['Size',      profile?.size      || '—'],
                    ['Founded',   profile?.founded   || '—'],
                    ['Website',   profile?.website   || '—'],
                    ['Contact',   user?.email],
                    ['HQ',        profile?.location  || '—'],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ color: 'var(--hint)', padding: '6px 0', width: '40%' }}>{k}</td>
                      <td style={{ fontWeight: 500, padding: '6px 0' }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card">
              <div className="card-title">About</div>
              <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>
                {profile?.about || 'No company description yet. Click "Edit Profile" to add one.'}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
