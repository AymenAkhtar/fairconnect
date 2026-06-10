import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../../api/axios'

const PILL = { pending:'pill-amber', confirmed:'pill-green', completed:'pill-blue', cancelled:'pill-red' }

function ScheduleModal({ applications, onClose, onSave }) {
  const [form, setForm] = useState({ applicationId:'', preferredDate:'', preferredTime:'', notes:'' })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const handle = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.applicationId) { setError('Please select an application'); return }
    setLoading(true)
    try {
      await onSave(form)
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Could not schedule interview')
    }
    setLoading(false)
  }

  const shortlisted = applications.filter(a => a.status === 'shortlisted')

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-title">Schedule Interview</div>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Select Application (Shortlisted only)</label>
            <select className="form-input form-select" name="applicationId" value={form.applicationId} onChange={handle} required>
              <option value="">Choose a job application…</option>
              {shortlisted.map(a => (
                <option key={a._id} value={a._id}>
                  {a.jobId?.title} — {a.jobId?.companyId?.name}
                </option>
              ))}
            </select>
            {shortlisted.length === 0 && (
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:4 }}>
                No shortlisted applications yet. Apply to jobs first.
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Preferred Date</label>
            <input className="form-input" type="date" name="preferredDate" value={form.preferredDate}
              onChange={handle} required min={new Date().toISOString().split('T')[0]} />
          </div>

          <div className="form-group">
            <label className="form-label">Preferred Time</label>
            <select className="form-input form-select" name="preferredTime" value={form.preferredTime} onChange={handle} required>
              <option value="">Select a time slot…</option>
              {['9:00 AM','9:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM',
                '12:00 PM','1:00 PM','2:00 PM','2:30 PM','3:00 PM','3:30 PM','4:00 PM'].map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <textarea className="form-input" name="notes" value={form.notes} onChange={handle} rows={3}
              placeholder="Any specific topics, questions, or preferences…" style={{ resize:'vertical' }} />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || shortlisted.length === 0}>
              {loading ? 'Scheduling…' : 'Schedule Interview'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Interviews() {
  const [interviews, setInterviews]   = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading]         = useState(true)
  const [modal, setModal]             = useState(false)
  const [msg, setMsg]                 = useState('')

  const fmtDate = (d) => {
    if (!d) return { day:'--', month:'---', full:'—' }
    const dt = new Date(d)
    return {
      day:   dt.getDate(),
      month: dt.toLocaleString('en-PK', { month:'short' }),
      full:  dt.toLocaleDateString('en-PK', { weekday:'short', day:'numeric', month:'long' }),
    }
  }

  useEffect(() => {
    Promise.all([
      api.get('/interviews/me'),
      api.get('/applications/me'),
    ]).then(([ivRes, appRes]) => {
      setInterviews(ivRes.data)
      setApplications(appRes.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const handleSchedule = async (form) => {
    const { data } = await api.post('/interviews/schedule', form)
    setInterviews(prev => [data, ...prev])
    setMsg('Interview scheduled successfully!')
    setTimeout(() => setMsg(''), 4000)
  }

  if (loading) return <div className="empty-state">Loading interviews…</div>

  return (
    <>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div style={{ fontSize:13, color:'var(--muted)' }}>
          {interviews.length} interview{interviews.length !== 1 ? 's' : ''} scheduled
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>
          + Schedule Interview
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {!interviews.length && (
        <div className="empty-state">
          <div style={{ fontSize:36, marginBottom:12 }}>🗓</div>
          <div style={{ fontWeight:500, marginBottom:6 }}>No interviews yet</div>
          <div style={{ fontSize:12, color:'var(--hint)', marginBottom:16 }}>
            Get shortlisted for a job, then schedule your interview here.
          </div>
          <button className="btn btn-primary" onClick={() => setModal(true)}>Schedule Interview</button>
        </div>
      )}

      {interviews.map(iv => {
        const { day, month, full } = fmtDate(iv.date)
        return (
          <div className="interview-row" key={iv._id}>
            <div className="interview-date">
              <div className="interview-day">{day}</div>
              <div className="interview-month">{month}</div>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>
                {iv.applicationId?.jobId?.title || 'Interview'} — {iv.companyId?.name || 'Company'}
              </div>
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:3 }}>
                🕐 {iv.time || 'TBD'} &nbsp;·&nbsp; 📅 {full} &nbsp;·&nbsp; 📍 {iv.venue || 'TBD'}
              </div>
              {iv.notes && (
                <div style={{ fontSize:11, color:'var(--muted)', marginTop:3 }}>📝 {iv.notes}</div>
              )}
            </div>
            <span className={`pill ${PILL[iv.status] || 'pill-blue'}`}>{iv.status}</span>
          </div>
        )
      })}

      {modal && (
        <ScheduleModal
          applications={applications}
          onClose={() => setModal(false)}
          onSave={handleSchedule}
        />
      )}
    </>
  )
}
