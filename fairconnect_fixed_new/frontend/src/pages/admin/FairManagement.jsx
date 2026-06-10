import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchFairs, createFair, updateFair, deleteFair } from '../../store/slices/fairsSlice'

const STATUS_PILL = { active:'pill-green', upcoming:'pill-blue', completed:'pill-amber' }
const fmt = d => d ? new Date(d).toLocaleDateString('en-PK',{day:'numeric',month:'short',year:'numeric'}) : '—'

// ── FAIR FORM MODAL ──────────────────────────────────────────────────────────
function FairModal({ fair, onClose, onSave }) {
  const isEdit = !!fair
  const [form, setForm]   = useState(fair || { title:'', date:'', venue:'', description:'', status:'upcoming' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handle = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setErrors(p => ({ ...p, [e.target.name]: '' }))
  }

  const validate = () => {
    const e = {}
    if (!form.title.trim())  e.title  = 'Fair title is required'
    if (!form.date)          e.date   = 'Date is required'
    if (!form.venue.trim())  e.venue  = 'Venue is required'
    if (form.date && new Date(form.date) < new Date('2020-01-01')) e.date = 'Enter a valid date'
    return e
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    await onSave(form)
    setLoading(false)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-title">{isEdit ? 'Edit Job Fair' : 'Create Job Fair'}</div>
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Fair Title *</label>
            <input className="form-input" name="title" value={form.title} onChange={handle}
              placeholder="e.g. Spring Job Fair 2026"
              style={{ borderColor: errors.title ? 'var(--red)' : '' }} />
            {errors.title && <div className="error-text">{errors.title}</div>}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div className="form-group" style={{ margin:0 }}>
              <label className="form-label">Date *</label>
              <input className="form-input" type="date" name="date"
                value={form.date?.slice(0,10)} onChange={handle}
                min="2024-01-01" max="2030-12-31"
                style={{ borderColor: errors.date ? 'var(--red)' : '' }} />
              {errors.date && <div className="error-text">{errors.date}</div>}
            </div>
            <div className="form-group" style={{ margin:0 }}>
              <label className="form-label">Status</label>
              <select className="form-input form-select" name="status" value={form.status} onChange={handle}>
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Venue *</label>
            <input className="form-input" name="venue" value={form.venue} onChange={handle}
              placeholder="FAST Islamabad – Main Hall"
              style={{ borderColor: errors.venue ? 'var(--red)' : '' }} />
            {errors.venue && <div className="error-text">{errors.venue}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" name="description" value={form.description} onChange={handle}
              rows={3} placeholder="Brief description of the event…" style={{ resize:'vertical' }} />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Update Fair' : 'Create Fair'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── FAIR DETAIL MODAL ────────────────────────────────────────────────────────
function FairDetailModal({ fair, onClose, onEdit }) {
  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal-box" style={{ width:520 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:18 }}>
          <div>
            <div style={{ fontFamily:'Syne,sans-serif', fontSize:18, marginBottom:4 }}>{fair.title}</div>
            <span className={`pill ${STATUS_PILL[fair.status]}`}>{fair.status}</span>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:'var(--hint)' }}>✕</button>
        </div>

        <table style={{ width:'100%', fontSize:13, marginBottom:16 }}>
          <tbody>
            {[
              ['📅 Date',   fmt(fair.date)],
              ['📍 Venue',  fair.venue],
              ['👤 Created By', fair.createdBy?.name || 'Admin'],
              ['📋 Status', fair.status?.charAt(0).toUpperCase() + fair.status?.slice(1)],
            ].map(([k,v]) => (
              <tr key={k}>
                <td style={{ color:'var(--hint)', padding:'8px 0', width:'35%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                <td style={{ fontWeight:500, padding:'8px 0', borderBottom:'1px solid var(--border)' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {fair.description && (
          <div style={{ background:'#F7FAF9', borderRadius:8, padding:14, fontSize:13, color:'var(--muted)', lineHeight:1.7, marginBottom:16 }}>
            {fair.description}
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-primary" onClick={() => { onClose(); onEdit(fair) }}>✏️ Edit Fair</button>
        </div>
      </div>
    </div>
  )
}

export default function FairManagement() {
  const dispatch = useDispatch()
  const { items: fairs, loading } = useSelector(s => s.fairs)
  const [modal, setModal]   = useState(null)   // null | 'create' | fair obj
  const [viewing, setViewing] = useState(null) // null | fair obj
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { dispatch(fetchFairs()) }, [])

  const handleSave = async (formData) => {
    setError('')
    try {
      if (modal === 'create') await dispatch(createFair(formData)).unwrap()
      else await dispatch(updateFair({ id: modal._id, ...formData })).unwrap()
    } catch (e) {
      setError(e || 'Failed to save fair')
    }
  }

  const handleDelete = async (fair) => {
    try {
      await dispatch(deleteFair(fair._id)).unwrap()
      setDeleteConfirm(null)
    } catch {
      setError('Could not delete fair')
    }
  }

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:14 }}>
        <button className="btn btn-primary" onClick={() => setModal('create')}>+ Create Fair</button>
      </div>

      {loading && <div className="empty-state">Loading fairs…</div>}

      <div className="fair-grid">
        {fairs.map(f => (
          <div className="fair-card" key={f._id}>
            <div className="fair-card-header">
              <div>
                <div className="fair-card-title">{f.title}</div>
                <div className="fair-card-date">📅 {fmt(f.date)}</div>
              </div>
              <span className={`pill ${STATUS_PILL[f.status]||'pill-blue'}`}>{f.status}</span>
            </div>
            <div style={{ fontSize:12, color:'var(--muted)' }}>📍 {f.venue}</div>
            {f.description && <div style={{ fontSize:11, color:'var(--hint)', marginTop:5, lineHeight:1.5 }}>{f.description}</div>}
            <div className="fair-card-footer">
              <button className="btn btn-sm btn-approve" onClick={() => setModal(f)}>✏️ Edit</button>
              <button className="btn btn-sm btn-reject"  onClick={() => setDeleteConfirm(f)}>🗑 Delete</button>
              <button className="btn btn-sm btn-view"    onClick={() => setViewing(f)}>👁 View</button>
            </div>
          </div>
        ))}
        {!loading && !fairs.length && (
          <div className="empty-state" style={{ gridColumn:'1/-1' }}>No fairs yet. Create one!</div>
        )}
      </div>

      {/* Fair Form Modal */}
      {modal && <FairModal fair={modal==='create'?null:modal} onClose={()=>setModal(null)} onSave={handleSave} />}

      {/* Fair Detail Modal */}
      {viewing && <FairDetailModal fair={viewing} onClose={()=>setViewing(null)} onEdit={(f)=>setModal(f)} />}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setDeleteConfirm(null)}>
          <div className="modal-box" style={{ textAlign:'center', width:380 }}>
            <div style={{ fontSize:40, marginBottom:12 }}>⚠️</div>
            <div style={{ fontFamily:'Syne,sans-serif', fontSize:16, marginBottom:8 }}>Delete Fair?</div>
            <div style={{ fontSize:13, color:'var(--muted)', marginBottom:22 }}>
              Are you sure you want to delete <strong>"{deleteConfirm.title}"</strong>? This cannot be undone.
            </div>
            <div className="modal-footer" style={{ justifyContent:'center' }}>
              <button className="btn btn-ghost" onClick={()=>setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-reject" onClick={()=>handleDelete(deleteConfirm)}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
