import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './store'
import App from './App'
import './index.css'

// Initialize PostHog analytics
import posthog from 'posthog-js'
const POSTHOG_KEY  = import.meta.env.VITE_POSTHOG_KEY
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://app.posthog.com'
if (POSTHOG_KEY && POSTHOG_KEY !== 'your_posthog_key_here') {
  posthog.init(POSTHOG_KEY, {
    api_host:        POSTHOG_HOST,
    autocapture:     true,
    capture_pageview: true,
  })
  console.log('✅ PostHog initialized')
}

// Export for use in components
export { posthog }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
)
