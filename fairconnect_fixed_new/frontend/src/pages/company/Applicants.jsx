import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'

const PILL  = { pending:'pill-blue', shortlisted:'pill-amber', hired:'pill-green', rejected:'pill-red' }
const COLORS = [['#E1F5EE','#0F6E56'],['#E6F1FB','#0C447C'],['#FAEEDA','#633806'],['var(--red-l)','var(--red)']]

export default function Applicants() {
  const [items, setItems]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [statusFilter, setFilter] = useState('All')
  const [lastUpdated, setLast]    = useState(null)
  const [statusMsg, setStatusMsg] = useState('')

  const fetchApps = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/applications/company')
      setItems(data)
      setLast(new Date())
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Failed to load applicants. Please refresh.')
    }
    if (!silent) setLoading(false)
  }, [])

  useEffect(() => {
    fetchApps()
    const interval = setInterval(() => fetchApps(true), 8000)
    return () => clearInterval(interval)
  }, [])

  const handleStatusChange = async (appId, newStatus) => {
    setStatusMsg('')
    try {
      await api.put(`/applications/${appId}/status`, { status: newStatus })
      setItems(prev => prev.map(a => a._id === appId ? { ...a, status: newStatus } : a))
      setStatusMsg(`Status updated to "${newStatus}"`)
      setTimeout(() => setStatusMsg(''), 3000)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status')
      setTimeout(() => setError(''), 4000)
    }
  }

  const filtered = statusFilter === 'All' ? items : items.filter(a => a.status === statusFilter)

  const counts = { All: items.length }
  ;['pending','shortlisted','hired','rejected'].forEach(s => {
    counts[s] = items.filter(a => a.status === s).length
  })

  return (
    <>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div className="filter-bar" style={{ margin:0, flexWrap:'wrap', gap:6 }}>
          {[['All','All'],['pending','⏳ Pending'],['shortlisted','🎯 Shortlisted'],['hired','✅ Hired'],['rejected','❌ Rejected']].map(([key, label]) => (
            <span key={key}
              className={`pill filter-pill ${statusFilter===key ? (key==='hired'?'pill-green':key==='rejected'?'pill-red':key==='shortlisted'?'pill-amber':'pill-blue') : 'pill-blue'}`}
              style={{ cursor:'pointer', padding:'5px 12px', opacity: statusFilter===key ? 1 : 0.6 }}
              onClick={() => setFilter(key)}>
              {label} ({counts[key]})
            </span>
          ))}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <button className="btn btn-ghost" style={{ fontSize:12, padding:'4px 10px' }} onClick={() => fetchApps()}>↻ Refresh</button>
          <div style={{ fontSize:11, color:'var(--hint)', flexShrink:0 }}>
            Auto-refreshes · {lastUpdated?.toLocaleTimeString() || '—'}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}
      {loading && <div className="empty-state">Loading applicants…</div>}
      {!loading && !filtered.length && (
        <div className="empty-state">
          <div style={{ fontSize:32, marginBottom:10 }}>📋</div>
          <div>{statusFilter === 'All' ? 'No applicants yet. Post jobs to attract candidates!' : `No ${statusFilter} applications.`}</div>
        </div>
      )}

      {filtered.map((app, i) => {
        const [bg, tc] = COLORS[i % COLORS.length]
        const initials = app.studentId?.name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase() || '??'
        return (
          <div className="list-row" key={app._id}>
            <div className="company-logo" style={{ background:bg, color:tc }}>{initials}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>
                {app.studentId?.name || '—'}
                <span style={{ color:'var(--hint)', fontWeight:400, fontSize:12 }}> · {app.studentId?.email}</span>
              </div>
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:2 }}>
                {app.jobId?.title || 'Unknown Position'} · {app.fairId?.title || 'Direct Application'}
              </div>
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:2 }}>
                Applied: {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-PK',{day:'numeric',month:'short',year:'numeric'}) : '—'}
              </div>
            </div>
            <span className={`pill ${PILL[app.status]}`}>{app.status}</span>
            <select
              className="form-input form-select"
              value={app.status}
              onChange={e => handleStatusChange(app._id, e.target.value)}
              style={{ width:'auto', padding:'5px 28px 5px 10px', fontSize:12 }}>
              {['pending','shortlisted','hired','rejected'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        )
      })}
    </>
  )
}
