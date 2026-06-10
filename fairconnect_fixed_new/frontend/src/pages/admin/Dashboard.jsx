import { useEffect, useState, useCallback } from 'react'
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import api from '../../api/axios'

const PIE_COLORS = ['#1D9E75','#EF9F27','#E24B4A','#c8ead9']
const STATUS_PILL = { pending:'pill-blue', shortlisted:'pill-amber', hired:'pill-green', rejected:'pill-red' }

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchStats = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const { data } = await api.get('/analytics/dashboard')
      setStats(data)
      setLastUpdated(new Date())
    } catch {}
    if (!silent) setLoading(false)
  }, [])

  useEffect(() => {
    fetchStats()
    const interval = setInterval(() => fetchStats(true), 6000) // refresh every 6s
    return () => clearInterval(interval)
  }, [])

  if (loading) return <div className="empty-state">Loading dashboard...</div>

  const statusData = [
    { name:'Hired',       value: stats?.statusBreakdown?.hired       || 0 },
    { name:'Shortlisted', value: stats?.statusBreakdown?.shortlisted || 0 },
    { name:'Rejected',    value: stats?.statusBreakdown?.rejected    || 0 },
    { name:'Pending',     value: stats?.statusBreakdown?.pending     || 0 },
  ]

  // Build monthly bar data from recent apps
  const monthMap = { Jan:0, Feb:0, Mar:0, Apr:0, May:0, Jun:0 }
  ;(stats?.recentApplications || []).forEach(app => {
    const m = new Date(app.appliedAt || Date.now()).toLocaleString('en',{month:'short'})
    if (m in monthMap) monthMap[m]++
  })
  const barData = Object.entries(monthMap).map(([name, apps]) => ({ name, apps }))

  return (
    <>
      <div style={{ fontSize:11, color:'var(--hint)', textAlign:'right', marginBottom:10 }}>
        🔄 Live · Last updated: {lastUpdated?.toLocaleTimeString() || '—'}
      </div>

      {/* Stats */}
      <div className="stat-grid">
        {[
          { label:'Students',     value:stats?.totalStudents     || 0, sub:'Registered students',    up:true  },
          { label:'Companies',    value:stats?.totalCompanies    || 0, sub:'Approved companies',     up:false },
          { label:'Active Fairs', value:stats?.activeFairs       || 0, sub:'Upcoming & live',        up:false },
          { label:'Applications', value:stats?.totalApplications || 0, sub:'Total applications',     up:true  },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value.toLocaleString()}</div>
            <div className={`stat-sub ${s.up ? 'stat-up' : ''}`}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="chart-grid">
        <div className="card">
          <div className="card-title">Applications per Month <span className="card-title-sub">Recent data</span></div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={barData} barSize={24}>
              <XAxis dataKey="name" tick={{ fontSize:10, fill:'var(--hint)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize:11, borderRadius:6, border:'1px solid var(--border)' }} />
              <Bar dataKey="apps" fill="var(--brand)" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">Application Status</div>
          <div style={{ display:'flex', alignItems:'center', gap:16 }}>
            <PieChart width={100} height={100}>
              <Pie data={statusData} cx={45} cy={45} innerRadius={28} outerRadius={45} dataKey="value">
                {statusData.map((_,i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
            </PieChart>
            <div style={{ flex:1 }}>
              {statusData.map((item, i) => (
                <div key={item.name} style={{ display:'flex', alignItems:'center', gap:7, fontSize:12, marginBottom:5 }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:PIE_COLORS[i] }} />
                  {item.name}: <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="card">
        <div className="card-title">Recent Applications <span className="card-title-sub">Live updates</span></div>
        <table className="data-table">
          <thead><tr>
            <th>Student</th><th>Company</th><th>Position</th><th>Fair</th><th>Status</th>
          </tr></thead>
          <tbody>
            {(stats?.recentApplications || []).map(app => (
              <tr key={app._id}>
                <td>{app.studentId?.name || '—'}</td>
                <td>{app.jobId?.companyId?.name || '—'}</td>
                <td>{app.jobId?.title || '—'}</td>
                <td>{app.fairId?.title || '—'}</td>
                <td><span className={`pill ${STATUS_PILL[app.status] || 'pill-blue'}`}>{app.status}</span></td>
              </tr>
            ))}
            {!stats?.recentApplications?.length && (
              <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--hint)', padding:20 }}>No applications yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
