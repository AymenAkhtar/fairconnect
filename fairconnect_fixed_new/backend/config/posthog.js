// PostHog Analytics — tracks user activity for admin dashboard
// Free tier: posthog.com → Create account → Get API key → paste in .env

let client = null;

const init = () => {
  const key = process.env.POSTHOG_API_KEY;
  if (!key || key === 'your_posthog_api_key') {
    console.log('⚠️  PostHog not configured (add POSTHOG_API_KEY to .env)');
    return;
  }
  try {
    const { PostHog } = require('posthog-node');
    client = new PostHog(key, {
      host: process.env.POSTHOG_HOST || 'https://app.posthog.com',
      flushAt: 1,
      flushInterval: 0,
    });
    console.log('✅ PostHog analytics initialized');
  } catch (e) {
    console.log('⚠️  PostHog init failed:', e.message);
  }
};

const capture = (distinctId, event, properties = {}) => {
  if (!client) return;
  try {
    client.capture({ distinctId, event, properties });
  } catch {}
};

const shutdown = async () => {
  if (client) await client.shutdown();
};

module.exports = { init, capture, shutdown };
