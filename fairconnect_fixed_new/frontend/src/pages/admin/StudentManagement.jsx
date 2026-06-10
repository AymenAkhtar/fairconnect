import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'

const COLORS = [
  ['#E1F5EE','#0F6E56'],['#E6F1FB','#0C447C'],['#FAEEDA','#633806'],
  ['var(--red-l)','var(--red)'],['#E1F5EE','#0F6E56'],['#E6F1FB','#0C447C'],
]

export default function StudentManagement() {
  const [students, setStudents]   = useState([])
  const [search, setSearch]       = useState('')
  const [deptFilter, setDeptFilter] = useState('All')
  const [loading, setLoading]     = useState(true)
  const [selected, setSelected]   = useState(null) // for profile modal

  const fetchStudents = useCallback(async () => {
    try {
      const { data } = await api.get('/students')
      setStudents(data)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { fetchStudents() }, [])

  const handleDeactivate = async (id, isActive) => {
    try {
      await api.put(`/students/${id}/deactivate`)
      setStudents(prev => prev.map(s =>
        s._id === id ? { ...s, isActive: !isActive } : s
      ))
    } catch {}
  }

  const DEPTS = ['All', 'Software Engineering', 'Computer Science', 'Data Science', 'Cyber Security', 'AI & ML']

  const filtered = students.filter(s => {
    const matchSearch = !search ||
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.profile?.rollNumber?.includes(search) ||
      s.profile?.department?.toLowerCase().includes(search.toLowerCase())
    const matchDept = deptFilter === 'All' || s.profile?.department === deptFilter
    return matchSearch && matchDept
  })

  return (
    <>
      {/* Search + Filter Bar */}
      <div style={{ display:'flex', gap:10, marginBottom:14, flexWrap:'wrap' }}>
        <div className="search-bar" style={{ flex:1, margin:0, minWidth:240 }}>
          <span style={{ color:'var(--hint)', fontSize:16 }}>⌕</span>
          <input placeholder="Search by name, roll number, or department…"
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')}
            style={{ background:'none', border:'none', cursor:'pointer', color:'var(--hint)', fontSize:14 }}>✕</button>}
        </div>
        <select className="form-input form-select"
          value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
          style={{ width:'auto', padding:'9px 28px 9px 12px', fontSize:13 }}>
          {DEPTS.map(d => <option key={d}>{d}</option>)}
        </select>
      </div>

      {/* Stats bar */}
      <div style={{ display:'flex', gap:8, marginBottom:14, fontSize:12, color:'var(--muted)' }}>
        <span>Showing <strong>{filtered.length}</strong> of <strong>{students.length}</strong> students</span>
        <span style={{ color:'var(--hint)' }}>·</span>
        <span>Active: <strong style={{ color:'var(--brand)' }}>{students.filter(s => s.isActive !== false).length}</strong></span>
        <span style={{ color:'var(--hint)' }}>·</span>
        <span>Deactivated: <strong style={{ color:'var(--red)' }}>{students.filter(s => s.isActive === false).length}</strong></span>
      </div>

      {loading && <div className="empty-state">Loading students…</div>}

      <div className="student-grid">
        {filtered.map((s, i) => {
          const [bg, tc]    = COLORS[i % COLORS.length]
          const initials    = s.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
          const isDeactivated = s.isActive === false

          return (
            <div className="student-card" key={s._id}
              style={{ opacity: isDeactivated ? 0.6 : 1, position:'relative' }}>
              {isDeactivated && (
                <div style={{ position:'absolute', top:8, right:8 }}>
                  <span className="pill pill-red" style={{ fontSize:9 }}>Deactivated</span>
                </div>
              )}
              <div className="student-avatar" style={{ background:bg, color:tc }}>{initials}</div>
              <div style={{ fontWeight:500, fontSize:13 }}>{s.name}</div>
              <div style={{ fontSize:11, color:'var(--hint)' }}>
                {s.profile?.rollNumber || '—'} · {s.profile?.department || 'N/A'}
              </div>
              <div style={{ display:'flex', gap:12, justifyContent:'center', margin:'9px 0', fontSize:11 }}>
                <div style={{ textAlign:'center' }}>
                  <strong style={{ display:'block', fontSize:14 }}>{s.appCount || 0}</strong>apps
                </div>
                <div style={{ textAlign:'center' }}>
                  <strong style={{ display:'block', fontSize:14 }}>{s.profile?.gpa || '—'}</strong>GPA
                </div>
                <div style={{ textAlign:'center' }}>
                  <strong style={{ display:'block', fontSize:14 }}>{s.profile?.graduationYear || '—'}</strong>grad
                </div>
              </div>
              <div style={{ display:'flex', gap:6 }}>
                <button className="btn btn-sm btn-view" style={{ flex:1 }}
                  onClick={() => setSelected(s)}>View</button>
                <button
                  className={`btn btn-sm ${isDeactivated ? 'btn-approve' : 'btn-reject'}`}
                  style={{ flex:1 }}
                  onClick={() => handleDeactivate(s._id, s.isActive !== false)}>
                  {isDeactivated ? 'Activate' : 'Deactivate'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {!loading && !filtered.length && (
        <div className="empty-state">No students found matching your search.</div>
      )}

      {/* Student Profile Modal */}
      {selected && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="modal-box" style={{ width:500 }}>
            <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:20 }}>
              <div style={{ width:56, height:56, borderRadius:'50%', background:'var(--brand-l)', color:'#0F6E56', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:700, flexShrink:0 }}>
                {selected.name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontFamily:'Syne,sans-serif', fontSize:17 }}>{selected.name}</div>
                <div style={{ fontSize:12, color:'var(--hint)' }}>
                  {selected.profile?.rollNumber} · {selected.profile?.department}
                </div>
              </div>
              <button onClick={() => setSelected(null)}
                style={{ marginLeft:'auto', background:'none', border:'none', fontSize:18, cursor:'pointer', color:'var(--hint)' }}>✕</button>
            </div>

            <table style={{ width:'100%', fontSize:13 }}>
              <tbody>
                {[
                  ['Email',       selected.email],
                  ['Phone',       selected.profile?.phone || '—'],
                  ['GPA',         selected.profile?.gpa ? `${selected.profile.gpa} / 4.0` : '—'],
                  ['Graduation',  selected.profile?.graduationYear || '—'],
                  ['Location',    selected.profile?.location || '—'],
                  ['Applications', selected.appCount || 0],
                  ['Status',      selected.isActive === false ? 'Deactivated' : 'Active'],
                ].map(([k,v]) => (
                  <tr key={k}>
                    <td style={{ color:'var(--hint)', padding:'7px 0', width:'40%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                    <td style={{ fontWeight:500, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selected.profile?.skills?.length > 0 && (
              <div style={{ marginTop:14 }}>
                <div style={{ fontSize:12, color:'var(--hint)', marginBottom:6 }}>Skills</div>
                <div className="skills-wrap">
                  {selected.profile.skills.map(sk => <span key={sk} className="skill-tag">{sk}</span>)}
                </div>
              </div>
            )}

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
              <button
                className={`btn ${selected.isActive === false ? 'btn-approve' : 'btn-reject'}`}
                onClick={() => { handleDeactivate(selected._id, selected.isActive !== false); setSelected(null) }}>
                {selected.isActive === false ? '✓ Activate Account' : '⊘ Deactivate Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
