import { useEffect, useState, useCallback } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from 'recharts'
import api from '../../api/axios'

const PIE_COLORS  = ['#1D9E75','#EF9F27','#E24B4A','#185FA5']
const DEPT_COLORS = ['#1D9E75','#185FA5','#EF9F27','#E24B4A','#9b59b6']

export default function Analytics() {
  const [dash, setDash]   = useState(null)
  const [place, setPlace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [d, p] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/analytics/placement'),
      ])
      setDash(d.data)
      setPlace(p.data)
      setLastUpdated(new Date())
    } catch {}
    if (!silent) setLoading(false)
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(() => fetchAll(true), 8000) // auto-refresh every 8s
    return () => clearInterval(interval)
  }, [])

  if (loading) return <div className="empty-state">Loading analytics...</div>

  const statusBreakdown = dash?.statusBreakdown || {}
  const total = Object.values(statusBreakdown).reduce((a,b)=>a+b,0) || 1

  const pieData = [
    { name:'Hired',       value: statusBreakdown.hired       || 0 },
    { name:'Shortlisted', value: statusBreakdown.shortlisted || 0 },
    { name:'Rejected',    value: statusBreakdown.rejected    || 0 },
    { name:'Pending',     value: statusBreakdown.pending     || 0 },
  ]

  // Build monthly trend from recent applications
  const monthlyMap = {}
  ;(dash?.recentApplications || []).forEach(app => {
    const m = new Date(app.appliedAt || Date.now()).toLocaleString('en-PK', { month:'short' })
    monthlyMap[m] = (monthlyMap[m] || 0) + 1
  })
  const monthlyData = Object.entries(monthlyMap).map(([month, apps]) => ({ month, apps }))

  // Company traffic
  const companyMap = {}
  ;(dash?.recentApplications || []).forEach(app => {
    const name = app.jobId?.companyId?.name?.split(' ')[0] || 'Other'
    companyMap[name] = (companyMap[name] || 0) + 1
  })
  const boothData = Object.entries(companyMap)
    .map(([name, visits]) => ({ name, visits }))
    .sort((a,b) => b.visits - a.visits).slice(0, 7)

  const deptData = [
    { dept:'SE',  rate:78 }, { dept:'CS',  rate:68 },
    { dept:'DS',  rate:72 }, { dept:'CyS', rate:51 }, { dept:'AI',  rate:85 },
  ]

  const placePct = Number(place?.placementRate) || 0
  const avgApps  = place?.avgAppsPerStudent || 0
  const totalCos = place?.totalCompanies || 0

  return (
    <>
      {/* Last updated */}
      <div style={{ fontSize:11, color:'var(--hint)', textAlign:'right', marginBottom:10 }}>
        🔄 Auto-refreshes every 8s &nbsp;·&nbsp; Last updated: {lastUpdated?.toLocaleTimeString() || '—'}
      </div>

      {/* Metric cards */}
      <div className="analytics-grid">
        {[
          { label:'Placement Rate',      value:`${placePct}%`, pct:placePct,                  color:'var(--brand)' },
          { label:'Avg Apps / Student',  value:String(avgApps), pct:Math.min(avgApps*15,100), color:'var(--blue)' },
          { label:'Approved Companies',  value:String(totalCos), pct:Math.min(totalCos,100),  color:'#EF9F27' },
        ].map(m => (
          <div className="metric-card" key={m.label}>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value" style={{ color:m.color }}>{m.value}</div>
            <div className="progress-bg"><div className="progress-fill" style={{ width:`${m.pct}%`, background:m.color }} /></div>
          </div>
        ))}
      </div>

      {/* Row 1: Pie + Bar */}
      <div className="chart-grid" style={{ marginBottom:14 }}>
        <div className="card">
          <div className="card-title">Application Status Breakdown</div>
          <div style={{ display:'flex', alignItems:'center', gap:20 }}>
            <PieChart width={140} height={140}>
              <Pie data={pieData} cx={65} cy={65} innerRadius={40} outerRadius={65} dataKey="value">
                {pieData.map((_,i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
            </PieChart>
            <div style={{ flex:1 }}>
              {pieData.map((item, i) => (
                <div key={item.name} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                  <div style={{ width:10, height:10, borderRadius:'50%', background:PIE_COLORS[i], flexShrink:0 }} />
                  <div style={{ flex:1, fontSize:12 }}>{item.name}</div>
                  <div style={{ fontSize:12, fontWeight:600 }}>{item.value}</div>
                  <div style={{ fontSize:11, color:'var(--hint)' }}>({Math.round(item.value/total*100)}%)</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Top Companies by Applications</div>
          {boothData.length ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={boothData} barSize={20}>
                <XAxis dataKey="name" tick={{ fontSize:10, fill:'var(--hint)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:10, fill:'var(--hint)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize:11, borderRadius:6, border:'1px solid var(--border)' }} />
                <Bar dataKey="visits" fill="var(--brand)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="empty-state" style={{ height:140, display:'flex', alignItems:'center', justifyContent:'center' }}>No application data yet.</div>}
        </div>
      </div>

      {/* Row 2: Monthly trend + Dept placement */}
      <div className="chart-grid" style={{ marginBottom:14 }}>
        <div className="card">
          <div className="card-title">Application Status Trend</div>
          {monthlyData.length ? (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize:10, fill:'var(--hint)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:10, fill:'var(--hint)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize:11, borderRadius:6 }} />
                <Line type="monotone" dataKey="apps" stroke="var(--brand)" strokeWidth={2} dot={{ fill:'var(--brand)', r:3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <div className="empty-state" style={{ height:140, display:'flex', alignItems:'center', justifyContent:'center' }}>No trend data yet.</div>}
        </div>

        <div className="card">
          <div className="card-title">Department-wise Placement Rate</div>
          {deptData.map((d, i) => (
            <div key={d.dept} style={{ marginBottom:9 }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:3 }}>
                <span>{{ SE:'Software Eng', CS:'Computer Sci', DS:'Data Science', CyS:'Cyber Security', AI:'AI & ML' }[d.dept]}</span>
                <span style={{ color:'var(--hint)', fontWeight:600 }}>{d.rate}%</span>
              </div>
              <div className="progress-bg">
                <div className="progress-fill" style={{ width:`${d.rate}%`, background:DEPT_COLORS[i] }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Summary stats */}
      <div className="card">
        <div className="card-title">Live Summary</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
          {[
            { label:'Total Students',     value:dash?.totalStudents     || 0, color:'var(--brand)' },
            { label:'Total Companies',    value:dash?.totalCompanies    || 0, color:'var(--blue)'  },
            { label:'Active Fairs',       value:dash?.activeFairs       || 0, color:'#EF9F27'      },
            { label:'Total Applications', value:dash?.totalApplications || 0, color:'var(--red)'   },
          ].map((s,i) => (
            <div key={s.label} style={{ textAlign:'center', padding:'14px 0', borderRight: i < 3 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ fontSize:30, fontWeight:700, color:s.color }}>{s.value.toLocaleString()}</div>
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:5 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
