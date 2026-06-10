import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchAllApplications, updateStatus } from '../../store/slices/applicationsSlice'

const PILL = { pending: 'pill-blue', shortlisted: 'pill-amber', hired: 'pill-green', rejected: 'pill-red' }

export default function AdminApplications() {
  const dispatch = useDispatch()
  const { items, loading } = useSelector(s => s.applications)

  useEffect(() => { dispatch(fetchAllApplications()) }, [])

  return (
    <>
      <div className="filter-bar">
        {['All', 'Pending', 'Shortlisted', 'Hired', 'Rejected'].map(f => (
          <span key={f} className="pill filter-pill pill-blue" style={{ cursor: 'pointer' }}
            onClick={() => dispatch(fetchAllApplications(f !== 'All' ? { status: f.toLowerCase() } : {}))}>
            {f}
          </span>
        ))}
      </div>

      {loading && <div className="empty-state">Loading…</div>}

      {items.map(app => (
        <div className="list-row" key={app._id}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 500, fontSize: 13 }}>
              {app.studentId?.name} <span style={{ color: 'var(--hint)', fontWeight: 400, fontSize: 12 }}>{app.studentId?.email}</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--hint)', marginTop: 2 }}>
              {app.jobId?.title} · {app.jobId?.companyId?.name} · {app.fairId?.title}
            </div>
          </div>
          <span className={`pill ${PILL[app.status]}`}>{app.status}</span>
          <select
            className="form-input form-select"
            value={app.status}
            onChange={e => dispatch(updateStatus({ id: app._id, status: e.target.value }))}
            style={{ width: 'auto', padding: '4px 28px 4px 8px', fontSize: 12 }}
          >
            {['pending', 'shortlisted', 'hired', 'rejected'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      ))}

      {!loading && !items.length && <div className="empty-state">No applications found.</div>}
    </>
  )
}
