import { useEffect, useState } from 'react'
import api from '../../api/axios'

export default function Reviews() {
  const [reviews, setReviews]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(false)
  const [form, setForm]         = useState({ companyId:'', jobId:'', rating:5, text:'' })
  const [companies, setCompanies] = useState([])
  const [jobs, setJobs]         = useState([])
  const [msg, setMsg]           = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api.get('/reviews/me').then(({ data }) => { setReviews(data); setLoading(false) }).catch(() => setLoading(false))
    api.get('/companies').then(({ data }) => setCompanies(data)).catch(() => {})
  }, [])

  // When company changes, fetch their jobs so student can optionally pick one
  const handleCompanyChange = async (companyId) => {
    setForm(p => ({ ...p, companyId, jobId: '' }))
    setJobs([])
    if (companyId) {
      try {
        const { data } = await api.get('/jobs', { params: { companyId } })
        setJobs(data || [])
      } catch { setJobs([]) }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.companyId) { setMsg('Please select a company'); return }
    if (!form.text.trim()) { setMsg('Please write your review'); return }
    setSubmitting(true)
    try {
      // Only send jobId if one was selected
      const payload = { companyId: form.companyId, rating: form.rating, text: form.text }
      if (form.jobId) payload.jobId = form.jobId

      const { data } = await api.post('/reviews', payload)
      setReviews(prev => [data, ...prev])
      setModal(false)
      setForm({ companyId:'', jobId:'', rating:5, text:'' })
      setJobs([])
      setMsg('Review submitted!')
      setTimeout(() => setMsg(''), 3000)
    } catch (err) {
      setMsg(err.response?.data?.message || 'Error submitting review')
      setTimeout(() => setMsg(''), 4000)
    }
    setSubmitting(false)
  }

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' }) : ''

  if (loading) return <div className="empty-state">Loading reviews...</div>

  return (
    <>
      {msg && <div className={`alert ${msg.includes('Error') || msg.includes('already') || msg.includes('select') || msg.includes('write') ? 'alert-error' : 'alert-success'}`}>{msg}</div>}
      <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:14 }}>
        <button className="btn btn-primary" onClick={() => { setModal(true); setMsg('') }}>+ Write Review</button>
      </div>

      {!reviews.length && <div className="empty-state">No reviews yet. Share your interview experience!</div>}

      {reviews.map(rv => (
        <div className="review-card" key={rv._id}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
            <div style={{ width:34, height:34, background:'var(--brand-l)', color:'#0F6E56', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, flexShrink:0 }}>
              {rv.companyId?.name?.[0] || 'C'}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>{rv.companyId?.name}{rv.jobId?.title ? ` — ${rv.jobId.title}` : ''}</div>
              <div className="stars">{'★'.repeat(rv.rating)}{'☆'.repeat(5 - rv.rating)}</div>
            </div>
            <div style={{ fontSize:11, color:'var(--hint)' }}>{fmtDate(rv.createdAt)}</div>
          </div>
          <div style={{ fontSize:12, color:'var(--muted)', lineHeight:1.7 }}>{rv.text}</div>
        </div>
      ))}

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal-box">
            <div className="modal-title">Write a Review</div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Company *</label>
                <select className="form-input form-select" value={form.companyId} onChange={e => handleCompanyChange(e.target.value)} required>
                  <option value="">Select company</option>
                  {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              {jobs.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Job Applied For <span style={{ color:'var(--hint)', fontWeight:400 }}>(optional)</span></label>
                  <select className="form-input form-select" value={form.jobId} onChange={e => setForm(p => ({ ...p, jobId:e.target.value }))}>
                    <option value="">— Select job (optional) —</option>
                    {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Rating *</label>
                <select className="form-input form-select" value={form.rating} onChange={e => setForm(p => ({ ...p, rating:Number(e.target.value) }))}>
                  {[5,4,3,2,1].map(r => <option key={r} value={r}>{r} Star{r > 1 ? 's' : ''}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Your Review *</label>
                <textarea className="form-input" rows={4} value={form.text} onChange={e => setForm(p => ({ ...p, text:e.target.value }))} placeholder="Share your interview experience..." required style={{ resize:'vertical' }} />
              </div>
              {msg && <div className="alert alert-error" style={{ marginBottom:10 }}>{msg}</div>}
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => { setModal(false); setMsg('') }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit Review'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
