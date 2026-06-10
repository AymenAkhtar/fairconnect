import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

export const fetchAllCompanies   = createAsyncThunk('companies/fetchAll',     async () => { const { data } = await api.get('/companies/all'); return data })
export const fetchPendingCompanies = createAsyncThunk('companies/fetchPending', async () => { const { data } = await api.get('/companies/pending'); return data })
export const approveCompany = createAsyncThunk('companies/approve', async (id, { rejectWithValue }) => {
  try { const { data } = await api.post(`/companies/approve/${id}`); return id }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})
export const rejectCompany = createAsyncThunk('companies/reject', async (id) => {
  await api.post(`/companies/reject/${id}`); return id
})

const companiesSlice = createSlice({
  name: 'companies',
  initialState: { items: [], pending: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchAllCompanies.pending,   (s) => { s.loading = true })
     .addCase(fetchAllCompanies.fulfilled, (s, a) => { s.loading = false; s.items = a.payload })
     .addCase(fetchPendingCompanies.fulfilled, (s, a) => { s.pending = a.payload })
     .addCase(approveCompany.fulfilled, (s, a) => {
       s.pending = s.pending.filter(c => c._id !== a.payload)
       const co = s.items.find(c => c._id === a.payload)
       if (co) co.isApproved = true
     })
     .addCase(rejectCompany.fulfilled, (s, a) => {
       s.pending = s.pending.filter(c => c._id !== a.payload)
     })
  },
})
export default companiesSlice.reducer
