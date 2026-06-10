import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

const userFromStorage = () => {
  try { return JSON.parse(localStorage.getItem('fcUser')) } catch { return null }
}

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', credentials)
    localStorage.setItem('fcUser', JSON.stringify(data))
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed')
  }
})

export const register = createAsyncThunk('auth/register', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', formData)
    // Company gets no token — just success message
    if (data.role === 'company' || !data.token) return { ...data, noToken: true }
    localStorage.setItem('fcUser', JSON.stringify(data))
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed')
  }
})

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue, getState }) => {
  try {
    const { data } = await api.get('/auth/me')
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message)
  }
})

// Poll approval status for pending companies
export const pollStatus = createAsyncThunk('auth/pollStatus', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/status')
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message)
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:    userFromStorage(),
    loading: false,
    error:   null,
  },
  reducers: {
    logout(state) {
      state.user = null
      state.error = null
      localStorage.removeItem('fcUser')
    },
    clearError(state) { state.error = null },
    setUserFromOAuth(state, action) {
      state.user = action.payload
      localStorage.setItem('fcUser', JSON.stringify(action.payload))
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending,    (s) => { s.loading = true; s.error = null })
      .addCase(login.fulfilled,  (s, a) => {
        s.loading = false
        s.user = a.payload
        // Identify user in PostHog
        try {
          import('posthog-js').then(({ default: posthog }) => {
            posthog.identify(a.payload._id, { name: a.payload.name, email: a.payload.email, role: a.payload.role })
          })
        } catch {}
      })
      .addCase(login.rejected,   (s, a) => { s.loading = false; s.error = a.payload })

      .addCase(register.pending,   (s) => { s.loading = true; s.error = null })
      .addCase(register.fulfilled, (s, a) => {
        s.loading = false
        // Only set user if token exists (students)
        if (a.payload.token) s.user = a.payload
      })
      .addCase(register.rejected,  (s, a) => { s.loading = false; s.error = a.payload })

      .addCase(fetchMe.fulfilled, (s, a) => {
        if (s.user) {
          const updated = { ...s.user, ...a.payload }
          s.user = updated
          localStorage.setItem('fcUser', JSON.stringify(updated))
        }
      })
      .addCase(fetchMe.rejected, (s) => {
        // Token invalid - logout
        s.user = null
        localStorage.removeItem('fcUser')
      })

      .addCase(pollStatus.fulfilled, (s, a) => {
        if (s.user) {
          s.user.isApproved = a.payload.isApproved
          s.user.isRejected = a.payload.isRejected
          localStorage.setItem('fcUser', JSON.stringify(s.user))
        }
      })
  },
})

export const { logout, clearError, setUserFromOAuth } = authSlice.actions
export default authSlice.reducer
