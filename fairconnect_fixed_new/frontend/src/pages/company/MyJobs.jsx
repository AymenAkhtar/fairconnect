import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchMyJobs, createJob, updateJob, deleteJob } from '../../store/slices/jobsSlice'

function JobModal({ job, onClose, onSave }) {
  // When editing, convert tags array back to comma-separated string
  const initialForm = job
    ? { ...job, tags: Array.isArray(job.tags) ? job.tags.join(', ') : (job.tags || '') }
    : { title: '', type: 'Full-time', location: '', salary: '', description: '', tags: '' }

  const [form, setForm]     = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const handle = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setErrors(p => ({ ...p, [e.target.name]: '' }))
    setServerError('')
  }

  const validate = () => {
    const e = {}
    if (!form.title.trim())       e.title       = 'Job title is required'
    if (!form.type)               e.type        = 'Job type is required'
    if (!form.location.trim())    e.location    = 'Location is required'
    if (!form.salary.trim())      e.salary      = 'Salary range is required'
    if (!form.description.trim()) e.description = 'Description is required'
    return e
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    setServerError('')
    try {
      await onSave({ ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) })
      onClose()
    } catch (err) {
      setServerError(err?.message || 'Failed to save job. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-title">{job ? 'Edit Job' : 'Post a Job'}</div>
        {serverError && <div className="alert alert-error" style={{ marginBottom:10 }}>{serverError}</div>}
        <form onSubmit={submit} noValidate>
          <div className="form-group">
            <label className="form-label">Job Title *</label>
            <input className="form-input" name="title" value={form.title} onChange={handle}
              placeholder="e.g. Backend Developer"
              style={{ borderColor:errors.title?'var(--red)':'' }} />
            {errors.title && <div className="error-text">{errors.title}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Type *</label>
            <select className="form-input form-select" name="type" value={form.type} onChange={handle}
              style={{ borderColor:errors.type?'var(--red)':'' }}>
              <option>Full-time</option><option>Part-time</option><option>Internship</option>
            </select>
            {errors.type && <div className="error-text">{errors.type}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Location *</label>
            <input className="form-input" name="location" value={form.location} onChange={handle}
              placeholder="Lahore"
              style={{ borderColor:errors.location?'var(--red)':'' }} />
            {errors.location && <div className="error-text">{errors.location}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Salary Range *</label>
            <input className="form-input" name="salary" value={form.salary} onChange={handle}
              placeholder="PKR 80k–120k"
              style={{ borderColor:errors.salary?'var(--red)':'' }} />
            {errors.salary && <div className="error-text">{errors.salary}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Tags <span style={{ color:'var(--hint)', fontWeight:400 }}>(comma-separated)</span></label>
            <input className="form-input" name="tags" value={form.tags} onChange={handle}
              placeholder="Node.js, MongoDB, REST API" />
          </div>
          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea className="form-input" name="description" value={form.description} onChange={handle}
              rows={3} style={{ resize: 'vertical', borderColor:errors.description?'var(--red)':'' }}
              placeholder="Describe the role, responsibilities, and requirements..." />
            {errors.description && <div className="error-text">{errors.description}</div>}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save Job'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function MyJobs() {
  const dispatch = useDispatch()
  const { myJobs: jobs, loading, error } = useSelector(s => s.jobs)
  const [modal, setModal] = useState(null)
  const [saveError, setSaveError] = useState('')

  useEffect(() => { dispatch(fetchMyJobs()) }, [])

  const handleSave = async (data) => {
    setSaveError('')
    let result
    if (modal === 'create') result = await dispatch(createJob(data))
    else result = await dispatch(updateJob({ id: modal._id, ...data }))
    // If thunk rejected, throw so modal shows error
    if (result?.error) throw new Error(result.payload || 'Save failed')
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => { setModal('create'); setSaveError('') }}>+ Post a Job</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="empty-state">Loading jobs…</div>}
      {jobs.map(j => (
        <div className="list-row job-row" key={j._id}>
          <div className="job-logo" style={{ background: 'var(--brand-l)', color: '#0F6E56' }}>
            {j.companyId?.name?.[0] || 'C'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{j.title}</div>
            <div style={{ fontSize: 11, color: 'var(--hint)', marginTop: 2 }}>{j.location} · {j.salary}</div>
            <div style={{ marginTop: 6 }}><span className="pill pill-blue">{j.type}</span></div>
          </div>
          <span className={`pill ${j.isActive ? 'pill-green' : 'pill-amber'}`}>{j.isActive ? 'Active' : 'Draft'}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-sm btn-view" onClick={() => { setModal(j); setSaveError('') }}>Edit</button>
            <button className="btn btn-sm btn-reject" onClick={() => { if (window.confirm('Delete this job?')) dispatch(deleteJob(j._id)) }}>Delete</button>
          </div>
        </div>
      ))}
      {!loading && !jobs.length && <div className="empty-state">No job postings yet. Create one!</div>}
      {modal && <JobModal job={modal === 'create' ? null : modal} onClose={() => { setModal(null); setSaveError('') }} onSave={handleSave} />}
    </>
  )
}
