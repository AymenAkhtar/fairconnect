import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'

function validate(form) {
  const e = {}
  if (!form.name.trim())   e.name = 'Full name is required'
  else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'

  if (!form.email.trim())  e.email = 'Email is required'
  else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email address'
  else if (form.role === 'student' && !form.email.toLowerCase().endsWith('@nu.edu.pk'))
    e.email = 'Students must register with a @nu.edu.pk email address'

  if (!form.password)      e.password = 'Password is required'
  else if (form.password.length < 6) e.password = 'Password must be at least 6 characters'

  if (form.password && form.confirmPassword !== undefined && form.password !== form.confirmPassword)
    e.confirmPassword = 'Passwords do not match'

  if (form.role === 'student' && form.rollNumber && !/^\d{2}[a-zA-Z]-\d{4}$/.test(form.rollNumber))
    e.rollNumber = 'Format: 22i-2715'

  return e
}

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm]     = useState({ name:'', email:'', password:'', confirmPassword:'', role:'student', rollNumber:'', department:'', industry:'' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [showPass, setShowPass] = useState(false)

  const handle = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setErrors(p => ({ ...p, [e.target.name]: '' }))
    setServerError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      await api.post('/auth/register', form)
      navigate(form.role === 'company' ? '/login?registered=company' : '/login?registered=student')
    } catch (err) {
      setServerError(err.response?.data?.message || 'Registration failed. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-title">Create Account</div>
        <div className="auth-sub">Join FairConnect today</div>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Name */}
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input className="form-input" name="name" placeholder="Amna Malik" value={form.name} onChange={handle}
              style={{ borderColor:errors.name?'var(--red)':'' }} />
            {errors.name && <div className="error-text">{errors.name}</div>}
          </div>

          {/* Role — choose first so email hint shows */}
          <div className="form-group">
            <label className="form-label">I am a *</label>
            <select className="form-input form-select" name="role" value={form.role} onChange={handle}>
              <option value="student">Student</option>
              <option value="company">Company / Recruiter</option>
            </select>
          </div>

          {/* Email */}
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input className="form-input" type="email" name="email"
              placeholder={form.role === 'student' ? 'i222715@nu.edu.pk' : 'recruiter@company.com'}
              value={form.email} onChange={handle}
              style={{ borderColor:errors.email?'var(--red)':'' }} />
            {form.role === 'student' && !errors.email && (
              <div style={{ fontSize:11, color:'var(--hint)', marginTop:4 }}>⚠️ Only @nu.edu.pk email addresses are accepted for students</div>
            )}
            {errors.email && <div className="error-text">{errors.email}</div>}
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label">Password * <span style={{ color:'var(--hint)',fontWeight:400 }}>(min. 6 characters)</span></label>
            <div style={{ position:'relative' }}>
              <input className="form-input" type={showPass?'text':'password'} name="password" placeholder="••••••••" value={form.password} onChange={handle}
                style={{ borderColor:errors.password?'var(--red)':'', paddingRight:36 }} />
              <button type="button" onClick={()=>setShowPass(p=>!p)}
                style={{ position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',cursor:'pointer',color:'var(--hint)',fontSize:14 }}>
                {showPass?'🙈':'👁'}
              </button>
            </div>
            {errors.password && <div className="error-text">{errors.password}</div>}
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label className="form-label">Confirm Password *</label>
            <input className="form-input" type="password" name="confirmPassword" placeholder="••••••••" value={form.confirmPassword} onChange={handle}
              style={{ borderColor:errors.confirmPassword?'var(--red)':'' }} />
            {errors.confirmPassword && <div className="error-text">{errors.confirmPassword}</div>}
          </div>

          {/* Student fields */}
          {form.role === 'student' && (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Roll Number</label>
                  <input className="form-input" name="rollNumber" placeholder="22i-2715" value={form.rollNumber} onChange={handle}
                    style={{ borderColor:errors.rollNumber?'var(--red)':'' }} />
                  {errors.rollNumber && <div className="error-text">{errors.rollNumber}</div>}
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Department</label>
                  <select className="form-input form-select" name="department" value={form.department} onChange={handle}>
                    <option value="">Select…</option>
                    {['Software Engineering','Computer Science','Data Science','Cyber Security','AI & ML'].map(d=><option key={d}>{d}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Company fields */}
          {form.role === 'company' && (
            <>
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input className="form-input" name="industry" placeholder="e.g. Software Development" value={form.industry} onChange={handle} />
              </div>
              <div className="alert" style={{ background:'#FAEEDA',border:'1px solid #BA7517',color:'#BA7517',borderRadius:8,padding:'10px 14px',fontSize:12,marginBottom:14 }}>
                ⚠️ Company accounts require admin (TPO) approval before you can login.
              </div>
            </>
          )}

          <button className="btn btn-primary" style={{ width:'100%', padding:10 }} type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></div>
      </div>
    </div>
  )
}
