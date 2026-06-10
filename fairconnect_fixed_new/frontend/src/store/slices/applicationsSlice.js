import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

export const fetchMyApplications = createAsyncThunk('applications/fetchMine', async (params = {}) => {
  const { data } = await api.get('/applications/me', { params }); return data
})
export const fetchAllApplications = createAsyncThunk('applications/fetchAll', async (params = {}) => {
  const { data } = await api.get('/applications/all', { params }); return data
})
export const fetchCompanyApplications = createAsyncThunk('applications/fetchCompany', async (params = {}) => {
  const { data } = await api.get('/applications/company', { params }); return data
})
export const applyToJob = createAsyncThunk('applications/apply', async (payload, { rejectWithValue }) => {
  try { const { data } = await api.post('/applications', payload); return data }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})
export const updateStatus = createAsyncThunk('applications/updateStatus', async ({ id, status }, { rejectWithValue }) => {
  try { const { data } = await api.put(`/applications/${id}/status`, { status }); return data }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})

const applicationsSlice = createSlice({
  name: 'applications',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchMyApplications.pending,   (s) => { s.loading = true })
     .addCase(fetchMyApplications.fulfilled, (s, a) => { s.loading = false; s.items = a.payload })
     .addCase(fetchMyApplications.rejected,  (s, a) => { s.loading = false; s.error = a.error.message })
     .addCase(fetchAllApplications.fulfilled, (s, a) => { s.items = a.payload })
     .addCase(fetchCompanyApplications.fulfilled, (s, a) => { s.items = a.payload })
     .addCase(applyToJob.fulfilled, (s, a) => { s.items.unshift(a.payload) })
     .addCase(updateStatus.fulfilled, (s, a) => {
       const i = s.items.findIndex(x => x._id === a.payload._id)
       if (i !== -1) s.items[i] = { ...s.items[i], status: a.payload.status }
     })
  },
})
export default applicationsSlice.reducer
