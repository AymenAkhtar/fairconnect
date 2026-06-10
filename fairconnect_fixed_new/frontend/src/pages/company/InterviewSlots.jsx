import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../../api/axios'

const VENUE_OPTIONS = [
  'Booth 1', 'Booth 2', 'Booth 3', 'Booth 4', 'Booth 5',
  'Booth 6', 'Booth 7', 'Booth 8', 'Booth 9', 'Booth 10',
  'Hall A - Table 1', 'Hall A - Table 2', 'Hall A - Table 3',
  'Hall B - Table 1', 'Hall B - Table 2', 'Hall B - Table 3',
  'Conference Room 1', 'Conference Room 2',
  'Meeting Room A', 'Meeting Room B',
  'Interview Suite 1', 'Interview Suite 2',
]

// Returns today's date in YYYY-MM-DD format for min attribute
const todayStr = () => new Date().toISOString().split('T')[0]

function SlotModal({ onClose, onSave }) {
  const [form, setForm]         = useState({ studentName: '', role: '', date: '', time: '', venue: '' })
  const [errors, setErrors]     = useState({})
  const [loading, setLoading]   = useState(false)
  const [serverError, setServerError] = useState('')

  const handle = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setErrors(p => ({ ...p, [e.target.name]: '' }))
    setServerError('')
  }

  const validate = () => {
    const e = {}
    if (!form.date)         e.date  = 'Date is required'
    if (!form.time)         e.time  = 'Time is required'
    if (!form.venue.trim()) e.venue = 'Venue / Booth is required'

    // Past date check (frontend layer)
    if (form.date) {
      const selected = new Date(form.date)
      const today    = new Date()
      today.setHours(0, 0, 0, 0)
      if (selected < today) e.date = 'Interview date cannot be in the past'
    }

    // Past time check for today
    if (form.date && form.time) {
      const selectedDate = new Date(form.date)
      const today        = new Date()
      today.setHours(0, 0, 0, 0)
      const isToday = selectedDate.getTime() === today.getTime()
      if (isToday) {
        const [h, m] = form.time.split(':').map(Number)
        const slot   = new Date()
        slot.setHours(h, m, 0, 0)
        if (slot <= new Date()) e.time = 'Interview time cannot be in the past'
      }
    }

    return e
  }

  const handleSave = async () => {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    setServerError('')
    try {
      await onSave(form)
    } catch (err) {
      // Show the backend error message clearly
      setServerError(err?.response?.data?.message || err?.message || 'Failed to save slot. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-title">Add Interview Slot</div>

        {serverError && (
          <div className="alert alert-error" style={{ marginBottom: 12 }}>
            ⚠️ {serverError}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Candidate Name <span style={{ color: 'var(--hint)', fontSize: 11 }}>(optional)</span></label>
          <input className="form-input" name="studentName" value={form.studentName} onChange={handle} placeholder="e.g. Amna Malik" />
        </div>

        <div className="form-group">
          <label className="form-label">Position <span style={{ color: 'var(--hint)', fontSize: 11 }}>(optional)</span></label>
          <input className="form-input" name="role" value={form.role} onChange={handle} placeholder="e.g. Backend Developer" />
        </div>

        <div className="form-group">
          <label className="form-label">Date <span style={{ color: 'var(--red)' }}>*</span></label>
          <input
            className="form-input"
            type="date"
            name="date"
            value={form.date}
            min={todayStr()}
            onChange={handle}
            style={{ borderColor: errors.date ? 'var(--red)' : '' }}
          />
          {errors.date && <div className="error-text">⚠️ {errors.date}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">Time <span style={{ color: 'var(--red)' }}>*</span></label>
          <input
            className="form-input"
            type="time"
            name="time"
            value={form.time}
            onChange={handle}
            style={{ borderColor: errors.time ? 'var(--red)' : '' }}
          />
          {errors.time && <div className="error-text">⚠️ {errors.time}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">Venue / Booth <span style={{ color: 'var(--red)' }}>*</span></label>
          <select
            className="form-input form-select"
            name="venue"
            value={form.venue}
            onChange={handle}
            style={{ borderColor: errors.venue ? 'var(--red)' : '' }}
          >
            <option value="">— Select a venue —</option>
            {VENUE_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
          </select>
          {errors.venue && <div className="error-text">⚠️ {errors.venue}</div>}
        </div>

        <div style={{ fontSize: 11, color: 'var(--hint)', marginTop: -4, marginBottom: 12 }}>
          💡 You can only schedule interviews for today or future dates.
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? 'Saving…' : 'Save Slot'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function InterviewSlots() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading]       = useState(true)
  const [modal, setModal]           = useState(false)
  const [error, setError]           = useState('')
  const [statusError, setStatusError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    api.get('/interviews/company')
      .then(({ data }) => { setInterviews(data); setLoading(false) })
      .catch(err => {
        setError(err.response?.data?.message || 'Failed to load interview slots. Please refresh.')
        setLoading(false)
      })
  }, [])

  const fmtDate = (d) => {
    if (!d) return { day: '--', month: '---' }
    const dt = new Date(d)
    return { day: dt.getDate(), month: dt.toLocaleString('en-PK', { month: 'short' }) }
  }

  const PILL = { pending: 'pill-amber', confirmed: 'pill-green', completed: 'pill-blue', cancelled: 'pill-red' }

  const handleStatusChange = async (id, newStatus) => {
    setStatusError('')
    try {
      await api.put(`/interviews/${id}`, { status: newStatus })
      setInterviews(prev => prev.map(i => i._id === id ? { ...i, status: newStatus } : i))
      setSuccessMsg(`Status updated to "${newStatus}"`)
      setTimeout(() => setSuccessMsg(''), 3000)
    } catch (err) {
      setStatusError(err.response?.data?.message || 'Failed to update status')
      setTimeout(() => setStatusError(''), 4000)
    }
  }

  if (loading) return <div className="empty-state">Loading interviews...</div>

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => { setModal(true); setError('') }}>+ Add Slot</button>
      </div>

      {error        && <div className="alert alert-error">{error}</div>}
      {statusError  && <div className="alert alert-error">{statusError}</div>}
      {successMsg   && <div className="alert alert-success">✅ {successMsg}</div>}

      {!interviews.length && (
        <div className="empty-state">
          <div style={{ fontSize: 32, marginBottom: 10 }}>📅</div>
          <div>No interviews scheduled yet. Click "+ Add Slot" to create one.</div>
        </div>
      )}

      {interviews.map((iv) => {
        const { day, month } = fmtDate(iv.date)
        const candidateName  = iv.studentId?.name || iv.studentName || 'Candidate'
        const position       = iv.applicationId?.jobId?.title || iv.role || 'Position not set'
        return (
          <div className="interview-row" key={iv._id}>
            <div className="interview-date">
              <div className="interview-day">{day}</div>
              <div className="interview-month">{month}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: 13 }}>
                {candidateName} — {position}
              </div>
              <div style={{ fontSize: 11, color: 'var(--hint)', marginTop: 2 }}>
                🕐 {iv.time || 'TBD'} · 📍 {iv.venue || 'TBD'}
              </div>
            </div>
            <span className={`pill ${PILL[iv.status] || 'pill-blue'}`}>{iv.status}</span>
            <select
              className="form-input form-select"
              value={iv.status}
              onChange={e => handleStatusChange(iv._id, e.target.value)}
              style={{ width: 'auto', padding: '4px 28px 4px 8px', fontSize: 12 }}
            >
              {['pending', 'confirmed', 'completed', 'cancelled'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        )
      })}

      {modal && (
        <SlotModal
          onClose={() => setModal(false)}
          onSave={async (form) => {
            const { data } = await api.post('/interviews', form)
            setInterviews(prev => [data, ...prev])
            setModal(false)
            setSuccessMsg('Interview slot added successfully!')
            setTimeout(() => setSuccessMsg(''), 3000)
          }}
        />
      )}
    </>
  )
}
