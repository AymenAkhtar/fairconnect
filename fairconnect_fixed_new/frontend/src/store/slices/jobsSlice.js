import { createSlice, createAsyncThunk } from "@reduxjs/toolkit"
import api from "../../api/axios"

export const fetchJobs = createAsyncThunk("jobs/fetchAll", async (params = {}) => {
  const { data } = await api.get("/jobs", { params }); return data
})
export const fetchMyJobs = createAsyncThunk("jobs/fetchMine", async () => {
  const { data } = await api.get("/jobs/company/mine"); return data
})
export const createJob = createAsyncThunk("jobs/create", async (jobData, { rejectWithValue }) => {
  try { const { data } = await api.post("/jobs", jobData); return data }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})
export const updateJob = createAsyncThunk("jobs/update", async ({ id, ...rest }, { rejectWithValue }) => {
  try { const { data } = await api.put(`/jobs/${id}`, rest); return data }
  catch (e) { return rejectWithValue(e.response?.data?.message) }
})
export const deleteJob = createAsyncThunk("jobs/delete", async (id) => {
  await api.delete(`/jobs/${id}`); return id
})

const jobsSlice = createSlice({
  name: "jobs",
  initialState: { items: [], myJobs: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchJobs.pending,    (s) => { s.loading = true })
     .addCase(fetchJobs.fulfilled,  (s, a) => { s.loading = false; s.items = a.payload })
     .addCase(fetchJobs.rejected,   (s, a) => { s.loading = false; s.error = a.error.message })
     .addCase(fetchMyJobs.fulfilled,(s, a) => { s.myJobs = a.payload })
     .addCase(createJob.fulfilled,  (s, a) => { s.myJobs.unshift(a.payload) })
     .addCase(updateJob.fulfilled,  (s, a) => { const i = s.myJobs.findIndex(j => j._id === a.payload._id); if (i !== -1) s.myJobs[i] = a.payload })
     .addCase(deleteJob.fulfilled,  (s, a) => { s.myJobs = s.myJobs.filter(j => j._id !== a.payload) })
  },
})
export default jobsSlice.reducer
