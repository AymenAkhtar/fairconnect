import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchJobs } from '../../store/slices/jobsSlice'
import { applyToJob } from '../../store/slices/applicationsSlice'
import api from '../../api/axios'

const COLORS = [
  ['#E1F5EE','#0F6E56'],['#E6F1FB','#0C447C'],['#FAEEDA','#633806'],
  ['var(--red-l)','var(--red)'],['#E1F5EE','#0F6E56'],['#E6F1FB','#0C447C'],
]

function JobDetailModal({ job, onClose, onApply, applied, applying }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ width:500 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:18 }}>
          <div style={{ width:48, height:48, borderRadius:10, background:'var(--brand-l)', color:'#0F6E56', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:700 }}>
            {job.companyId?.name?.[0] || '?'}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:'Syne,sans-serif', fontSize:16 }}>{job.title}</div>
            <div style={{ fontSize:12, color:'var(--hint)' }}>{job.companyId?.name} · {job.location}</div>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', fontSize:18, cursor:'pointer', color:'var(--hint)' }}>✕</button>
        </div>

        <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:16 }}>
          <span className="pill pill-blue">{job.type}</span>
          <span className="pill pill-green">{job.salary}</span>
          {(job.tags||[]).map(t => <span key={t} className="tag-chip">{t}</span>)}
        </div>

        {job.description && (
          <div style={{ fontSize:13, color:'var(--muted)', lineHeight:1.7, marginBottom:16, background:'#F7FAF9', padding:12, borderRadius:8 }}>
            {job.description}
          </div>
        )}

        <table style={{ width:'100%', fontSize:13, marginBottom:18 }}>
          <tbody>
            {[
              ['Company',  job.companyId?.name || '—'],
              ['Location', job.location || '—'],
              ['Type',     job.type || '—'],
              ['Salary',   job.salary || '—'],
              ['Fair',     job.fairId?.title || '—'],
            ].map(([k,v]) => (
              <tr key={k}>
                <td style={{ color:'var(--hint)', padding:'5px 0', width:'35%' }}>{k}</td>
                <td style={{ fontWeight:500, padding:'5px 0' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-primary" style={{ minWidth:120 }}
            onClick={() => { onApply(job); onClose() }}
            disabled={applied || applying}>
            {applied ? '✓ Applied' : applying ? 'Applying…' : '📨 Apply Now'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function BrowseJobs() {
  const dispatch = useDispatch()
  const { items: jobs, loading } = useSelector(s => s.jobs)
  const [search, setSearch]     = useState('')
  const [typeFilter, setType]   = useState('All')
  const [locFilter, setLoc]     = useState('All')
  const [applying, setApplying] = useState(null)
  const [applied, setApplied]   = useState(new Set())
  const [msg, setMsg]           = useState('')
  // Clear any stale errors on mount
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    dispatch(fetchJobs())
    // Load already-applied jobs
    api.get('/applications/me').then(({ data }) => {
      const ids = new Set(data.map(a => a.jobId?._id || a.jobId))
      setApplied(ids)
    }).catch(() => {}) // silently fail - user just won't see applied state
  }, [])

  const locations = ['All', ...new Set(jobs.map(j => j.location).filter(Boolean))]

  const filtered = jobs.filter(j => {
    const matchSearch = !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.companyId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      (j.tags||[]).some(t => t.toLowerCase().includes(search.toLowerCase()))
    const matchType = typeFilter === 'All' || j.type === typeFilter
    const matchLoc  = locFilter  === 'All' || j.location === locFilter
    return matchSearch && matchType && matchLoc
  })

  const handleApply = async (job) => {
    if (applied.has(job._id)) return
    setApplying(job._id)
    const result = await dispatch(applyToJob({ jobId: job._id, fairId: job.fairId?._id || job.fairId }))
    setApplying(null)
    if (applyToJob.fulfilled.match(result)) {
      try { import('posthog-js').then(({default:ph})=>ph.capture('job_applied',{jobTitle:job.title,company:job.companyId?.name,type:job.type})) } catch {}
      setApplied(prev => new Set([...prev, job._id]))
      setMsg(`✅ Applied to ${job.title} at ${job.companyId?.name}!`)
    } else {
      const errMsg = result.payload || ''
      // Don't show auth errors as user-facing messages
      if (!errMsg.includes('only') && !errMsg.includes('authorized') && !errMsg.includes('token')) {
        setMsg(errMsg || 'Could not apply — you may have already applied.')
      } else {
        setMsg('Already applied or session expired. Please refresh.')
      }
    }
    setTimeout(() => setMsg(''), 4000)
  }

  return (
    <>
      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

      {/* Search + Filters */}
      <div className="search-bar">
        <span style={{ color:'var(--hint)', fontSize:16 }}>⌕</span>
        <input placeholder="Search job title, company, or skill tag…"
          value={search} onChange={e => setSearch(e.target.value)} />
        {search && <button onClick={() => setSearch('')}
          style={{ background:'none', border:'none', cursor:'pointer', color:'var(--hint)', fontSize:14 }}>✕</button>}
      </div>

      <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap', alignItems:'center' }}>
        <span style={{ fontSize:12, color:'var(--hint)' }}>Filter by:</span>
        {['All','Full-time','Internship','Part-time'].map(t => (
          <span key={t} className={`pill filter-pill ${typeFilter === t ? 'pill-green' : 'pill-blue'}`}
            style={{ cursor:'pointer', padding:'5px 12px' }} onClick={() => setType(t)}>{t}</span>
        ))}
        <select className="form-input form-select"
          value={locFilter} onChange={e => setLoc(e.target.value)}
          style={{ width:'auto', padding:'5px 28px 5px 10px', fontSize:12, marginLeft:'auto' }}>
          {locations.map(l => <option key={l}>{l}</option>)}
        </select>
      </div>

      <div style={{ fontSize:12, color:'var(--hint)', marginBottom:12 }}>
        Showing <strong>{filtered.length}</strong> jobs
        {applied.size > 0 && <span> · Applied to <strong style={{ color:'var(--brand)' }}>{applied.size}</strong></span>}
      </div>

      {loading && <div className="empty-state">Loading jobs…</div>}

      {filtered.map((job, i) => {
        const [bg, tc]   = COLORS[i % COLORS.length]
        const isApplied  = applied.has(job._id)
        const isApplying = applying === job._id
        return (
          <div className="list-row job-row" key={job._id} onClick={() => setSelected(job)}>
            <div className="job-logo" style={{ background:bg, color:tc }}>
              {job.companyId?.name?.[0] || '?'}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>{job.title}</div>
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:2 }}>
                {job.companyId?.name} · {job.location} · {job.salary}
              </div>
              <div style={{ display:'flex', gap:5, marginTop:7, flexWrap:'wrap' }}>
                <span className="pill pill-blue">{job.type}</span>
                {(job.tags||[]).slice(0,4).map(tag => <span key={tag} className="tag-chip">{tag}</span>)}
              </div>
            </div>
            <button
              className={`btn ${isApplied ? 'btn-ghost' : 'btn-primary'}`}
              style={{ alignSelf:'center', flexShrink:0, minWidth:90 }}
              onClick={e => { e.stopPropagation(); handleApply(job) }}
              disabled={isApplying || isApplied}>
              {isApplied ? '✓ Applied' : isApplying ? '…' : 'Apply'}
            </button>
          </div>
        )
      })}

      {!loading && !filtered.length && (
        <div className="empty-state">No jobs found. Try different search or filters.</div>
      )}

      {selected && (
        <JobDetailModal
          job={selected}
          onClose={() => setSelected(null)}
          onApply={handleApply}
          applied={applied.has(selected._id)}
          applying={applying === selected._id}
        />
      )}
    </>
  )
}
