import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { login, clearError } from '../store/slices/authSlice'

function validateLogin(form) {
  const e = {}
  if (!form.email.trim())    e.email    = 'Email is required'
  else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email address'
  if (!form.password.trim()) e.password = 'Password is required'
  else if (form.password.length < 6) e.password = 'Password must be at least 6 characters'
  return e
}

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading, error } = useSelector(s => s.auth)

  const [form, setForm]     = useState({ email:'', password:'' })
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)
  const [showParamMsg, setShowParamMsg] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setShowParamMsg(false), 7000)
    return () => clearTimeout(t)
  }, [])

  const handle = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setErrors(p => ({ ...p, [e.target.name]: '' }))
    if (error) dispatch(clearError())
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validateLogin(form)
    if (Object.keys(errs).length) { setErrors(errs); return }
    dispatch(clearError())
    const result = await dispatch(login(form))
    if (login.fulfilled.match(result)) {
      const { role, isApproved, isRejected } = result.payload
      if (role === 'admin')                       navigate('/admin/dashboard')
      else if (role === 'company' && isRejected)  navigate('/login?rejected=true')
      else if (role === 'company' && !isApproved) navigate('/pending-approval')
      else if (role === 'company')                navigate('/company/jobs')
      else                                        navigate('/student/fairs')
    }
  }

  const registeredAs = params.get('registered')
  const wasRejected  = params.get('rejected') === 'true'
  const isPending    = error?.startsWith('PENDING:')
  const isRejected   = error?.startsWith('REJECTED:')
  const cleanError   = error?.replace(/^(PENDING:|REJECTED:)\s*/,'') || ''

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-title">FairConnect</div>
        <div className="auth-sub">Sign in to your account</div>

        {!error && showParamMsg && registeredAs === 'student' && (
          <div className="alert alert-success">✅ Account created! Please login below.</div>
        )}
        {!error && showParamMsg && registeredAs === 'company' && (
          <div className="alert" style={{ background:'#FAEEDA',border:'1px solid #BA7517',color:'#BA7517',borderRadius:8,padding:'10px 14px',fontSize:13,marginBottom:14 }}>
            ⏳ Company registered! Wait for admin (TPO) approval.
          </div>
        )}
        {!error && showParamMsg && wasRejected && !registeredAs && (
          <div className="alert alert-error">❌ Your company account was <strong>rejected</strong> by admin.</div>
        )}
        {error && (
          <div className={`alert ${isPending?'':' alert-error'}`}
            style={isPending?{background:'#FAEEDA',border:'1px solid #BA7517',color:'#BA7517',borderRadius:8,padding:'10px 14px',fontSize:13,marginBottom:14}:{}}>
            {isPending&&'⏳ '}{isRejected&&'❌ '}{cleanError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Email address</label>
            <input className="form-input" type="email" name="email"
              placeholder="you@nu.edu.pk" value={form.email} onChange={handle}
              style={{ borderColor:errors.email?'var(--red)':'' }} />
            {errors.email && <div className="error-text">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position:'relative' }}>
              <input className="form-input" type={showPass?'text':'password'} name="password"
                placeholder="••••••••" value={form.password} onChange={handle}
                style={{ borderColor:errors.password?'var(--red)':'', paddingRight:36 }} />
              <button type="button" onClick={()=>setShowPass(p=>!p)}
                style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--hint)', fontSize:14 }}>
                {showPass?'🙈':'👁'}
              </button>
            </div>
            {errors.password && <div className="error-text">{errors.password}</div>}
          </div>
          <button className="btn btn-primary" style={{ width:'100%', padding:10 }} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="divider">or</div>
        <button className="btn-google" onClick={()=>window.location.href='http://localhost:5000/api/auth/google'}>
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.2l6.7-6.7C35.8 2.5 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6C12.2 13 17.7 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.6 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.5 2.8-2.2 5.2-4.7 6.8l7.3 5.7c4.3-4 6.3-9.9 7.3-16.5z"/>
            <path fill="#FBBC05" d="M10.4 28.8A14.4 14.4 0 0 1 9.5 24c0-1.7.3-3.3.9-4.8l-7.8-6A23.9 23.9 0 0 0 0 24c0 3.9.9 7.6 2.6 10.8l7.8-6z"/>
            <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2.2 1.5-5 2.4-8.6 2.4-6.3 0-11.7-4.2-13.6-10l-7.8 6C6.6 42.6 14.6 48 24 48z"/>
          </svg>
          Continue with Google
        </button>

        <div className="auth-footer">Don't have an account? <Link to="/register">Register here</Link></div>
        <div style={{ background:'#F7FAF9',borderRadius:8,padding:'8px 12px',fontSize:11,color:'var(--hint)',marginTop:10,textAlign:'center' }}>
          <strong>Demo:</strong> admin@fast.edu.pk / admin123 &nbsp;|&nbsp; i222715@nu.edu.pk / student123
        </div>
      </div>
    </div>
  )
}
