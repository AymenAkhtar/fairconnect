import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'

const COLORS = ['#E1F5EE|#0F6E56','#E6F1FB|#0C447C','#FAEEDA|#633806','var(--red-l)|var(--red)','#E1F5EE|#0F6E56','#E6F1FB|#0C447C']

// ── COMPANY DETAIL MODAL ─────────────────────────────────────────────────────
function CompanyDetailModal({ company, onClose, onApprove, onReject }) {
  const co = company
  const initials = co.name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()
  const bg = '#E1F5EE', tc = '#0F6E56'

  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-box" style={{ width:500 }}>
        <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:20 }}>
          <div style={{ width:56, height:56, borderRadius:10, background:bg, color:tc, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, fontWeight:700, flexShrink:0 }}>
            {initials}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:'Syne,sans-serif', fontSize:17 }}>{co.name}</div>
            <div style={{ fontSize:12, color:'var(--hint)', marginTop:3 }}>{co.email}</div>
          </div>
          <span className={`pill ${co.isApproved?'pill-green':co.isRejected?'pill-red':'pill-amber'}`}>
            {co.isApproved?'Approved':co.isRejected?'Rejected':'Pending'}
          </span>
          <button onClick={onClose} style={{ background:'none',border:'none',fontSize:20,cursor:'pointer',color:'var(--hint)' }}>✕</button>
        </div>

        <table style={{ width:'100%', fontSize:13, marginBottom:16 }}>
          <tbody>
            {[
              ['Industry',    co.profile?.industry   || '—'],
              ['Company Size',co.profile?.size        || '—'],
              ['Founded',     co.profile?.founded     || '—'],
              ['Website',     co.profile?.website     || '—'],
              ['Location',    co.profile?.location    || '—'],
              ['Registered',  co.createdAt ? new Date(co.createdAt).toLocaleDateString('en-PK',{day:'numeric',month:'long',year:'numeric'}) : '—'],
            ].map(([k,v]) => (
              <tr key={k}>
                <td style={{ color:'var(--hint)', padding:'7px 0', width:'40%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                <td style={{ fontWeight:500, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {co.profile?.about && (
          <div style={{ background:'#F7FAF9', borderRadius:8, padding:12, fontSize:13, color:'var(--muted)', lineHeight:1.7, marginBottom:16 }}>
            {co.profile.about}
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          {!co.isApproved && !co.isRejected && (
            <>
              <button className="btn btn-reject"  onClick={()=>{onReject(co._id);onClose()}}>✗ Reject</button>
              <button className="btn btn-approve" onClick={()=>{onApprove(co._id);onClose()}}>✓ Approve</button>
            </>
          )}
          {co.isRejected && (
            <button className="btn btn-approve" onClick={()=>{onApprove(co._id);onClose()}}>Reconsider</button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CompanyApproval() {
  const [tab, setTab]           = useState('pending')
  const [all, setAll]           = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')
  const [lastUpdated, setLast]  = useState(null)
  const [viewing, setViewing]   = useState(null)

  const pending  = all.filter(c => !c.isApproved && !c.isRejected)
  const approved = all.filter(c => c.isApproved)
  const rejected = all.filter(c => c.isRejected)

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/companies/all')
      setAll(data)
      setLast(new Date())
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Failed to load companies')
    }
    if (!silent) setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(() => fetchData(true), 5000)
    return () => clearInterval(interval)
  }, [])

  const handleApprove = async (id) => {
    try {
      await api.post(`/companies/approve/${id}`)
      fetchData(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not approve')
    }
  }

  const handleReject = async (id) => {
    try {
      await api.post(`/companies/reject/${id}`)
      fetchData(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reject')
    }
  }

  const tabs = [
    ['pending',  `⏳ Pending (${pending.length})`,   'pill-amber',  pending],
    ['approved', `✅ Approved (${approved.length})`,  'pill-green',  approved],
    ['rejected', `❌ Rejected (${rejected.length})`,  'pill-red',    rejected],
  ]
  const list = tabs.find(t=>t[0]===tab)?.[3] || []

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:8 }}>
        <div className="filter-bar" style={{ margin:0 }}>
          {tabs.map(([key, label, cls]) => (
            <span key={key}
              className={`pill filter-pill ${tab===key?cls:'pill-blue'}`}
              style={{ cursor:'pointer', padding:'5px 14px', opacity:tab===key?1:0.6 }}
              onClick={()=>setTab(key)}>{label}
            </span>
          ))}
        </div>
        <div style={{ fontSize:11, color:'var(--hint)' }}>
          🔄 Auto-refresh · {lastUpdated?.toLocaleTimeString() || '—'}
        </div>
      </div>

      {loading && <div className="empty-state">Loading…</div>}
      {!loading && !list.length && (
        <div className="empty-state">
          {tab==='pending'?'No pending companies.':tab==='approved'?'No approved companies yet.':'No rejected companies.'}
        </div>
      )}

      {list.map((co, i) => {
        const [bg, tc] = COLORS[i % COLORS.length].split('|')
        const initials  = co.name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()
        return (
          <div className="list-row" key={co._id}>
            <div className="company-logo" style={{ background:bg, color:tc }}>{initials}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>{co.name}</div>
              <div style={{ fontSize:11, color:'var(--hint)' }}>
                {co.profile?.industry||'N/A'} · {co.profile?.location||'N/A'} · {co.email}
              </div>
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:2 }}>
                Registered: {co.createdAt?new Date(co.createdAt).toLocaleDateString('en-PK',{day:'numeric',month:'short',year:'numeric'}):'—'}
              </div>
            </div>
            <div style={{ display:'flex', gap:7, alignItems:'center' }}>
              {tab==='pending' && (
                <>
                  <button className="btn btn-sm btn-approve" onClick={()=>handleApprove(co._id)}>✓ Approve</button>
                  <button className="btn btn-sm btn-reject"  onClick={()=>handleReject(co._id)}>✗ Reject</button>
                </>
              )}
              {tab==='approved' && <span className="pill pill-green">Approved</span>}
              {tab==='rejected' && (
                <button className="btn btn-sm btn-approve" onClick={()=>handleApprove(co._id)}>Reconsider</button>
              )}
              <button className="btn btn-sm btn-view" onClick={()=>setViewing(co)}>👁 View</button>
            </div>
          </div>
        )
      })}

      {viewing && (
        <CompanyDetailModal
          company={viewing}
          onClose={()=>setViewing(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </>
  )
}
