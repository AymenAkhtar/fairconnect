import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../store/slices/authSlice'
import Chatbot from './Chatbot'

const NAV_CONFIG = {
  admin: {
    label: 'Admin (TPO)',
    groups: [
      { label: 'Overview', items: [
        { path: '/admin/dashboard',    icon: '◈', label: 'Dashboard' },
        { path: '/admin/analytics',    icon: '◉', label: 'Reports & Analytics' },
      ]},
      { label: 'Management', items: [
        { path: '/admin/fairs',        icon: '🎪', label: 'Job Fairs' },
        { path: '/admin/companies',    icon: '🏢', label: 'Company Approval' },
        { path: '/admin/students',     icon: '👥', label: 'Students' },
        { path: '/admin/applications', icon: '📋', label: 'Applications' },
      ]},
    ],
  },
  student: {
    label: 'Student',
    groups: [
      { label: 'Explore', items: [
        { path: '/student/fairs',    icon: '🎪', label: 'Browse Job Fairs' },
        { path: '/student/jobs',     icon: '💼', label: 'Browse Jobs' },
      ]},
      { label: 'My Activity', items: [
        { path: '/student/applications', icon: '📋', label: 'My Applications' },
        { path: '/student/interviews',   icon: '🗓',  label: 'Interviews' },
        { path: '/student/reviews',      icon: '⭐', label: 'Reviews' },
        { path: '/student/profile',      icon: '👤', label: 'My Profile' },
      ]},
    ],
  },
  company: {
    label: 'Recruiter',
    groups: [
      { label: 'Recruitment', items: [
        { path: '/company/jobs',        icon: '💼', label: 'Job Postings' },
        { path: '/company/applicants',  icon: '📋', label: 'Applicants' },
        { path: '/company/interviews',  icon: '🗓',  label: 'Interview Slots' },
      ]},
      { label: 'Profile', items: [
        { path: '/company/profile',     icon: '🏢', label: 'Company Profile' },
        { path: '/company/reviews',     icon: '⭐', label: 'Reviews Received' },
      ]},
    ],
  },
}

const PAGE_TITLES = {
  '/admin/dashboard':    'Dashboard',
  '/admin/analytics':    'Reports & Analytics',
  '/admin/fairs':        'Job Fair Management',
  '/admin/companies':    'Company Approval',
  '/admin/students':     'Student Management',
  '/admin/applications': 'Applications',
  '/student/fairs':      'Browse Job Fairs',
  '/student/jobs':       'Browse Jobs',
  '/student/applications': 'My Applications',
  '/student/interviews': 'Interviews',
  '/student/reviews':    'Reviews & Ratings',
  '/student/profile':    'My Profile',
  '/company/jobs':       'My Job Postings',
  '/company/applicants': 'Applicants',
  '/company/interviews': 'Interview Slots',
  '/company/profile':    'Company Profile',
  '/company/reviews':    'Reviews Received',
}

export default function Layout() {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const location  = useLocation()
  const user      = useSelector(s => s.auth.user)

  const config  = NAV_CONFIG[user?.role] || NAV_CONFIG.student
  const current = location.pathname
  const title   = PAGE_TITLES[current] || 'FairConnect'

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '??'

  const handleLogout = () => { dispatch(logout()); navigate('/login') }

  return (
    <div className="app-layout">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-title">FairConnect</div>
          <div className="sidebar-logo-sub">Job Fair Management System</div>
        </div>
        <div className="role-badge">
          <span className="role-dot" />
          {config.label}
        </div>
        <nav className="sidebar-nav">
          {config.groups.map(group => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map(item => (
                <button
                  key={item.path}
                  className={`nav-item ${current === item.path ? 'active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
          <div>
            <div className="nav-group-label">Account</div>
            <button className="nav-item" onClick={handleLogout}>
              <span className="nav-icon">🚪</span>
              Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* MAIN */}
      <div className="main-area">
        <header className="topbar">
          <span className="topbar-title">{title}</span>
          <div className="topbar-right">
            <button className="notif-btn">
              🔔<span className="notif-dot" />
            </button>
            <div className="user-avatar" title={user?.name}>{initials}</div>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </div>
      <Chatbot />
    </div>
  )
}
