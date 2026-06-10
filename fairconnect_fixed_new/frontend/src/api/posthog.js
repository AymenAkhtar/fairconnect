// PostHog Frontend Analytics
// Add VITE_POSTHOG_KEY=your_key to frontend/.env
// Get free key at: https://app.posthog.com

const POSTHOG_KEY  = import.meta.env.VITE_POSTHOG_KEY
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://app.posthog.com'

let ph = null

export const initPostHog = () => {
  if (!POSTHOG_KEY || POSTHOG_KEY === 'your_posthog_key') return
  try {
    import('posthog-js').then(({ default: posthog }) => {
      posthog.init(POSTHOG_KEY, { api_host: POSTHOG_HOST, autocapture: true })
      ph = posthog
    })
  } catch {}
}

export const track = (event, props = {}) => {
  if (ph) ph.capture(event, props)
}

export const identify = (userId, props = {}) => {
  if (ph) ph.identify(userId, props)
}
