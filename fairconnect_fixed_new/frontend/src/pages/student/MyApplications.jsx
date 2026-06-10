import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchMyApplications } from '../../store/slices/applicationsSlice'
import { useNavigate } from 'react-router-dom'

const PILL  = { pending:'pill-blue', shortlisted:'pill-amber', hired:'pill-green', rejected:'pill-red' }
const ICONS = { pending:'⏳', shortlisted:'🎯', hired:'✅', rejected:'❌' }

export default function MyApplications() {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const { items, loading } = useSelector(s => s.applications)
  const [activeTab, setActiveTab] = useState('All')

  useEffect(() => { dispatch(fetchMyApplications()) }, [])

  const counts = {
    All:         items.length,
    hired:       items.filter(a => a.status === 'hired').length,
    shortlisted: items.filter(a => a.status === 'shortlisted').length,
    pending:     items.filter(a => a.status === 'pending').length,
    rejected:    items.filter(a => a.status === 'rejected').length,
  }

  const filtered = activeTab === 'All' ? items : items.filter(a => a.status === activeTab)

  const fmtDate = d => d ? new Date(d).toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' }) : '—'

  return (
    <>
      {/* Tab filters */}
      <div className="filter-bar">
        {[
          ['All',         `All (${counts.All})`,                 'pill-blue'],
          ['hired',       `✅ Hired (${counts.hired})`,          'pill-green'],
          ['shortlisted', `🎯 Shortlisted (${counts.shortlisted})`, 'pill-amber'],
          ['pending',     `⏳ Pending (${counts.pending})`,      'pill-blue'],
          ['rejected',    `❌ Rejected (${counts.rejected})`,    'pill-red'],
        ].map(([key, label, cls]) => (
          <span key={key}
            className={`pill filter-pill ${activeTab === key ? cls : 'pill-blue'}`}
            style={{ cursor:'pointer', padding:'5px 12px', opacity: activeTab === key ? 1 : 0.6 }}
            onClick={() => setActiveTab(key)}>
            {label}
          </span>
        ))}
      </div>

      {loading && <div className="empty-state">Loading applications…</div>}

      {!loading && !filtered.length && (
        <div className="empty-state">
          <div style={{ fontSize:36, marginBottom:10 }}>📋</div>
          <div style={{ fontWeight:500, marginBottom:6 }}>
            {activeTab === 'All' ? 'No applications yet' : `No ${activeTab} applications`}
          </div>
          {activeTab === 'All' && (
            <div style={{ fontSize:12, color:'var(--hint)' }}>Browse jobs and start applying!</div>
          )}
        </div>
      )}

      {filtered.map(app => (
        <div className="list-row" key={app._id}
          style={{ borderLeft:`3px solid ${app.status==='hired'?'var(--brand)':app.status==='rejected'?'var(--red)':app.status==='shortlisted'?'var(--amber)':'var(--border)'}` }}>
          <div style={{ fontSize:20 }}>{ICONS[app.status]}</div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:500, fontSize:13 }}>{app.jobId?.title || '—'}</div>
            <div style={{ fontSize:11, color:'var(--hint)', marginTop:2 }}>
              {app.jobId?.companyId?.name || '—'} · {app.fairId?.title || '—'} · Applied: {fmtDate(app.appliedAt)}
            </div>
            {app.jobId?.type && (
              <div style={{ marginTop:5 }}><span className="pill pill-blue">{app.jobId.type}</span></div>
            )}
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
            <span className={`pill ${PILL[app.status]}`}>{app.status}</span>
            {app.status === 'shortlisted' && (
              <button className="btn btn-sm btn-approve"
                onClick={() => navigate('/student/interviews')}>
                Schedule Interview →
              </button>
            )}
            {app.status === 'hired' && (
              <button className="btn btn-sm btn-view"
                onClick={() => navigate('/student/reviews')}>
                Leave Review →
              </button>
            )}
          </div>
        </div>
      ))}
    </>
  )
}
