// ─── FAIRS SLICE ──────────────────────────────────────────────────────────────
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api/axios'

export const fetchFairs = createAsyncThunk('fairs/fetchAll', async (params = {}) => {
  const { data } = await api.get('/fairs', { params })
  return data
})
export const createFair = createAsyncThunk('fairs/create', async (fairData, { rejectWithValue }) => {
  try { const { data } = await api.post('/fairs', fairData); return data }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})
export const updateFair = createAsyncThunk('fairs/update', async ({ id, ...rest }, { rejectWithValue }) => {
  try { const { data } = await api.put(`/fairs/${id}`, rest); return data }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})
export const deleteFair = createAsyncThunk('fairs/delete', async (id) => {
  await api.delete(`/fairs/${id}`); return id
})

const fairsSlice = createSlice({
  name: 'fairs',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchFairs.pending,   (s) => { s.loading = true })
     .addCase(fetchFairs.fulfilled, (s, a) => { s.loading = false; s.items = a.payload })
     .addCase(fetchFairs.rejected,  (s, a) => { s.loading = false; s.error = a.error.message })
     .addCase(createFair.fulfilled, (s, a) => { s.items.unshift(a.payload) })
     .addCase(updateFair.fulfilled, (s, a) => { const i = s.items.findIndex(f => f._id === a.payload._id); if (i !== -1) s.items[i] = a.payload })
     .addCase(deleteFair.fulfilled, (s, a) => { s.items = s.items.filter(f => f._id !== a.payload) })
  },
})
export default fairsSlice.reducer
