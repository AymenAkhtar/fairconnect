import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchFairs } from '../../store/slices/fairsSlice'

export default function BrowseFairs() {
  const dispatch = useDispatch()
  const { items: fairs, loading } = useSelector(s => s.fairs)
  const [search, setSearch]       = useState('')
  const [passes, setPasses]       = useState({})   // fairId -> pass object
  const [registering, setRegistering] = useState(null)
  const [showPass, setShowPass]   = useState(null)

  useEffect(() => { dispatch(fetchFairs()) }, [])

  const filtered = fairs.filter(f =>
    ['active','upcoming'].includes(f.status) &&
    (!search || f.title.toLowerCase().includes(search.toLowerCase()) ||
     f.venue.toLowerCase().includes(search.toLowerCase()))
  )

  const fmt = d => d ? new Date(d).toLocaleDateString('en-PK', { weekday:'short', day:'numeric', month:'long', year:'numeric' }) : '—'

  const handleRegister = (fair) => {
    setRegistering(fair._id)
    setTimeout(() => {
      const pass = {
        fairId:    fair._id,
        fairTitle: fair.title,
        date:      fair.date,
        venue:     fair.venue,
        passCode:  `FC-${fair._id.toString().slice(-6).toUpperCase()}-${Date.now().toString().slice(-4)}`,
        issuedAt:  new Date().toLocaleString('en-PK'),
      }
      setPasses(prev => ({ ...prev, [fair._id]: pass }))
      setRegistering(null)
      setShowPass(pass)
    }, 800)
  }

  const STATUS_COLOR = { active:'pill-green', upcoming:'pill-blue', completed:'pill-amber' }

  return (
    <>
      {/* Search */}
      <div className="search-bar">
        <span style={{ color:'var(--hint)', fontSize:16 }}>⌕</span>
        <input placeholder="Search job fairs by name, venue, or date…"
          value={search} onChange={e => setSearch(e.target.value)} />
        {search && <button onClick={() => setSearch('')}
          style={{ background:'none', border:'none', cursor:'pointer', color:'var(--hint)', fontSize:14 }}>✕</button>}
      </div>

      {loading && <div className="empty-state">Loading fairs…</div>}

      <div className="fair-grid">
        {filtered.map(f => {
          const hasPass = passes[f._id]
          return (
            <div className="fair-card" key={f._id}>
              <div className="fair-card-header">
                <div>
                  <div className="fair-card-title">{f.title}</div>
                  <div className="fair-card-date">📅 {fmt(f.date)}</div>
                </div>
                <span className={`pill ${STATUS_COLOR[f.status]}`}>{f.status}</span>
              </div>
              <div style={{ fontSize:12, color:'var(--muted)', marginBottom:6 }}>📍 {f.venue}</div>
              {f.description && (
                <div style={{ fontSize:12, color:'var(--hint)', lineHeight:1.6, marginBottom:8 }}>{f.description}</div>
              )}
              <div className="fair-card-footer">
                {hasPass ? (
                  <>
                    <span className="pill pill-green" style={{ padding:'6px 12px', fontSize:11 }}>✓ Registered</span>
                    <button className="btn btn-ghost" style={{ flex:1 }}
                      onClick={() => setShowPass(hasPass)}>🎫 View Pass</button>
                  </>
                ) : (
                  <button className="btn btn-primary" style={{ flex:1 }}
                    onClick={() => handleRegister(f)}
                    disabled={registering === f._id}>
                    {registering === f._id ? 'Registering…' : '🎫 Register & Get Entry Pass'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
        {!loading && !filtered.length && (
          <div className="empty-state" style={{ gridColumn:'1/-1' }}>No open job fairs found.</div>
        )}
      </div>

      {/* Entry Pass Modal */}
      {showPass && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowPass(null)}>
          <div className="modal-box" style={{ textAlign:'center', width:420 }}>
            {/* Pass design */}
            <div style={{ background:'linear-gradient(135deg, #1D9E75, #185FA5)', borderRadius:12, padding:28, color:'white', marginBottom:20 }}>
              <div style={{ fontSize:11, opacity:0.8, letterSpacing:2, marginBottom:4 }}>ENTRY PASS</div>
              <div style={{ fontFamily:'Syne,sans-serif', fontSize:20, marginBottom:16 }}>{showPass.fairTitle}</div>
              <div style={{ background:'rgba(255,255,255,0.15)', borderRadius:8, padding:'10px 16px', marginBottom:12 }}>
                <div style={{ fontSize:22, fontWeight:700, letterSpacing:3 }}>{showPass.passCode}</div>
                <div style={{ fontSize:11, opacity:0.8, marginTop:2 }}>Scan or show at entrance</div>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, opacity:0.9 }}>
                <span>📅 {fmt(showPass.date)}</span>
                <span>📍 {showPass.venue}</span>
              </div>
            </div>
            <div style={{ fontSize:12, color:'var(--hint)', marginBottom:18 }}>
              Issued: {showPass.issuedAt}
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn btn-ghost" style={{ flex:1 }} onClick={() => setShowPass(null)}>Close</button>
              <button className="btn btn-primary" style={{ flex:1 }}
                onClick={() => { window.print() }}>🖨 Print Pass</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
