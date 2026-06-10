import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setUserFromOAuth } from '../store/slices/authSlice'
import api from '../api/axios'

export default function OAuthSuccess() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()

  useEffect(() => {
    const token = params.get('token')
    const role  = params.get('role')
    if (!token) { navigate('/login'); return }

    const tempUser = { token, role }
    localStorage.setItem('fcUser', JSON.stringify(tempUser))
    dispatch(setUserFromOAuth(tempUser))

    api.get('/auth/me').then(({ data }) => {
      const fullUser = { ...data, token }
      localStorage.setItem('fcUser', JSON.stringify(fullUser))
      dispatch(setUserFromOAuth(fullUser))
      if (role === 'admin')            navigate('/admin/dashboard')
      else if (role === 'company' && data.isApproved) navigate('/company/jobs')
      else if (role === 'company')     navigate('/pending-approval')
      else                             navigate('/student/fairs')
    }).catch(() => navigate('/login'))
  }, [])

  return (
    <div className="auth-page">
      <div style={{ textAlign:'center', color:'var(--hint)' }}>
        <div style={{ fontSize:32 }}>⏳</div>
        <p style={{ marginTop:12 }}>Signing you in…</p>
      </div>
    </div>
  )
}
