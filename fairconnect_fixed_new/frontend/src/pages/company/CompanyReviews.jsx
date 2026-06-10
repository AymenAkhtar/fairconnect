import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../../api/axios'

export default function CompanyReviews() {
  const user    = useSelector(s => s.auth.user)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/reviews/company/${user._id}`)
      .then(({ data }) => { setReviews(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' }) : ''

  if (loading) return <div className="empty-state">Loading reviews...</div>

  return (
    <>
      {reviews.length > 0 && (
        <div className="card" style={{ marginBottom:14, display:'flex', alignItems:'center', gap:24 }}>
          <div style={{ textAlign:'center', minWidth:100 }}>
            <div style={{ fontSize:36, fontWeight:700, color:'var(--brand)' }}>{avg.toFixed(1)}</div>
            <div className="stars">{'★'.repeat(Math.round(avg))}{'☆'.repeat(5-Math.round(avg))}</div>
            <div style={{ fontSize:11, color:'var(--hint)', marginTop:4 }}>{reviews.length} reviews</div>
          </div>
          <div style={{ flex:1 }}>
            {[5,4,3,2,1].map(s => {
              const count = reviews.filter(r => r.rating === s).length
              const pct   = reviews.length ? (count/reviews.length)*100 : 0
              return (
                <div key={s} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                  <span style={{ fontSize:11, color:'var(--hint)', width:12 }}>{s}</span>
                  <span style={{ color:'#EF9F27', fontSize:11 }}>★</span>
                  <div className="progress-bg" style={{ flex:1 }}><div className="progress-fill" style={{ width:`${pct}%`, background:'#EF9F27' }} /></div>
                  <span style={{ fontSize:11, color:'var(--hint)', width:16 }}>{count}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {!reviews.length && <div className="empty-state">No reviews received yet.</div>}

      {reviews.map(rv => (
        <div className="review-card" key={rv._id}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
            <div style={{ width:34, height:34, background:'var(--brand-l)', color:'#0F6E56', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, flexShrink:0 }}>
              {rv.studentId?.name?.[0] || 'S'}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>{rv.studentId?.name} — {rv.jobId?.title}</div>
              <div className="stars">{'★'.repeat(rv.rating)}{'☆'.repeat(5-rv.rating)}</div>
            </div>
            <div style={{ fontSize:11, color:'var(--hint)' }}>{fmtDate(rv.createdAt)}</div>
          </div>
          <div style={{ fontSize:12, color:'var(--muted)', lineHeight:1.7 }}>{rv.text}</div>
        </div>
      ))}
    </>
  )
}
