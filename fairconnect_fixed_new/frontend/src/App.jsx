import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { useEffect } from 'react'
import { logout, pollStatus } from './store/slices/authSlice'
import api from './api/axios'

import Login          from './pages/Login'
import Register       from './pages/Register'
import OAuthSuccess   from './pages/OAuthSuccess'
import Layout         from './components/Layout'

import Dashboard         from './pages/admin/Dashboard'
import Analytics         from './pages/admin/Analytics'
import FairManagement    from './pages/admin/FairManagement'
import CompanyApproval   from './pages/admin/CompanyApproval'
import StudentManagement from './pages/admin/StudentManagement'
import AdminApplications from './pages/admin/AdminApplications'

import BrowseFairs    from './pages/student/BrowseFairs'
import BrowseJobs     from './pages/student/BrowseJobs'
import MyApplications from './pages/student/MyApplications'
import Interviews     from './pages/student/Interviews'
import Reviews        from './pages/student/Reviews'
import Profile        from './pages/student/Profile'


import MyJobs         from './pages/company/MyJobs'
import Applicants     from './pages/company/Applicants'
import CompanyProfile from './pages/company/CompanyProfile'
import CompanyReviews from './pages/company/CompanyReviews'
import InterviewSlots from './pages/company/InterviewSlots'

// ── PENDING APPROVAL (auto-polls every 5 sec) ────────────────────────────────
function PendingApproval() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user     = useSelector(s => s.auth.user)

  useEffect(() => {
    const check = async () => {
      const result = await dispatch(pollStatus())
      if (pollStatus.fulfilled.match(result)) {
        const { isApproved, isRejected } = result.payload
        if (isApproved) navigate('/company/jobs', { replace: true })
        if (isRejected) { dispatch(logout()); navigate('/login?rejected=true', { replace: true }) }
      }
    }
    check() // check immediately on mount
    const interval = setInterval(check, 5000) // then every 5 sec
    return () => clearInterval(interval)
  }, [])

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)' }}>
      <div style={{ background:'white', border:'1px solid var(--border)', borderRadius:16, padding:40, textAlign:'center', width:420 }}>
        <div style={{ fontSize:52, marginBottom:16 }}>⏳</div>
        <div style={{ fontFamily:'Syne,sans-serif', fontSize:22, color:'var(--brand)', marginBottom:8 }}>Approval Pending</div>
        <div style={{ fontSize:13, color:'var(--muted)', lineHeight:1.7, marginBottom:8 }}>
          <strong>{user?.name}</strong> has been submitted for review.
        </div>
        <div style={{ fontSize:13, color:'var(--muted)', lineHeight:1.7, marginBottom:24 }}>
          Admin (TPO) will approve or reject your account.<br/>
          This page updates automatically.
        </div>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginBottom:24, color:'var(--hint)', fontSize:12 }}>
          <span style={{ display:'inline-block', width:8, height:8, borderRadius:'50%', background:'var(--brand)', animation:'pulse 1.5s infinite' }} />
          Checking every 5 seconds…
        </div>
        <button onClick={() => { dispatch(logout()); navigate('/login') }}
          style={{ background:'none', border:'1px solid var(--border2)', borderRadius:8, padding:'8px 20px', cursor:'pointer', fontSize:13, color:'var(--muted)', fontFamily:'DM Sans,sans-serif' }}>
          Logout
        </button>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  )
}

// ── AUTH GUARD ───────────────────────────────────────────────────────────────
function RequireAuth({ children, roles }) {
  const user     = useSelector(s => s.auth.user)
  const dispatch = useDispatch()

  useEffect(() => {
    if (user?.token) {
      api.get('/auth/me').catch(() => dispatch(logout()))
    }
  }, [])

  if (!user)                                        return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role))          return <Navigate to="/" replace />
  if (user.role === 'company' && user.isRejected)  return <Navigate to="/login?rejected=true" replace />
  if (user.role === 'company' && !user.isApproved) return <Navigate to="/pending-approval" replace />
  return children
}

// ── ROLE HOME ─────────────────────────────────────────────────────────────────
function RoleHome() {
  const user = useSelector(s => s.auth.user)
  if (!user)                                         return <Navigate to="/login" replace />
  if (user.role === 'admin')                         return <Navigate to="/admin/dashboard" replace />
  if (user.role === 'company' && user.isRejected)   return <Navigate to="/login?rejected=true" replace />
  if (user.role === 'company' && !user.isApproved)  return <Navigate to="/pending-approval" replace />
  if (user.role === 'company')                       return <Navigate to="/company/jobs" replace />
  return <Navigate to="/student/fairs" replace />
}

// ── PENDING WRAPPER ───────────────────────────────────────────────────────────
function PendingWrapper() {
  const user = useSelector(s => s.auth.user)
  if (!user) return <Navigate to="/login" replace />
  return <PendingApproval />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"            element={<Login />} />
        <Route path="/register"         element={<Register />} />
        <Route path="/oauth-success"    element={<OAuthSuccess />} />
        <Route path="/pending-approval" element={<PendingWrapper />} />
        <Route path="/"                 element={<RoleHome />} />

        <Route path="/admin" element={<RequireAuth roles={['admin']}><Layout /></RequireAuth>}>
          <Route path="dashboard"    element={<Dashboard />} />
          <Route path="analytics"    element={<Analytics />} />
          <Route path="fairs"        element={<FairManagement />} />
          <Route path="companies"    element={<CompanyApproval />} />
          <Route path="students"     element={<StudentManagement />} />
          <Route path="applications" element={<AdminApplications />} />
        </Route>

        <Route path="/student" element={<RequireAuth roles={['student']}><Layout /></RequireAuth>}>
          <Route path="fairs"        element={<BrowseFairs />} />
          <Route path="jobs"         element={<BrowseJobs />} />
          <Route path="applications" element={<MyApplications />} />
          <Route path="interviews"   element={<Interviews />} />
          <Route path="reviews"      element={<Reviews />} />
          <Route path="profile"      element={<Profile />} />
        </Route>

        <Route path="/company" element={<RequireAuth roles={['company']}><Layout /></RequireAuth>}>
          <Route path="jobs"       element={<MyJobs />} />
          <Route path="applicants" element={<Applicants />} />
          <Route path="interviews" element={<InterviewSlots />} />
          <Route path="profile"    element={<CompanyProfile />} />
          <Route path="reviews"    element={<CompanyReviews />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
