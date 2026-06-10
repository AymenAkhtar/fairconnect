import { configureStore } from '@reduxjs/toolkit'
import authReducer         from './slices/authSlice'
import fairsReducer        from './slices/fairsSlice'
import jobsReducer         from './slices/jobsSlice'
import applicationsReducer from './slices/applicationsSlice'
import companiesReducer    from './slices/companiesSlice'

export const store = configureStore({
  reducer: {
    auth:         authReducer,
    fairs:        fairsReducer,
    jobs:         jobsReducer,
    applications: applicationsReducer,
    companies:    companiesReducer,
  },
})
