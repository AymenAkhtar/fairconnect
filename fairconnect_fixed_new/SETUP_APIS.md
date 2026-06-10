# Google OAuth & PostHog Setup Guide

---

## 🔐 Google OAuth 2.0 Setup (5 minutes)

### Step 1 — Google Cloud Console
1. Go to: https://console.cloud.google.com
2. Create a new project → name it "FairConnect"
3. Left menu → **APIs & Services** → **Credentials**
4. Click **+ CREATE CREDENTIALS** → **OAuth client ID**
5. Application type: **Web application**
6. Name: FairConnect

### Step 2 — Add URLs
Under **Authorized redirect URIs**, add:
```
http://localhost:5000/api/auth/google/callback
```

### Step 3 — Copy credentials
You will get:
- **Client ID** (looks like: 123456789-abc.apps.googleusercontent.com)
- **Client Secret** (looks like: GOCSPX-xxx)

### Step 4 — Add to .env
Open `backend/.env` and replace:
```
GOOGLE_CLIENT_ID=paste_your_client_id_here
GOOGLE_CLIENT_SECRET=paste_your_client_secret_here
```

### Step 5 — Enable Google+ API
1. Left menu → **APIs & Services** → **Library**
2. Search "Google+ API" → Enable it
3. Also enable "Google Identity" API

Restart backend: `npm run dev`
✅ Google login will work!

---

## 📊 PostHog Analytics Setup (3 minutes)

### Step 1 — Create free account
1. Go to: https://app.posthog.com
2. Sign up with GitHub or email (free plan = 1M events/month)

### Step 2 — Get API key
1. After login → Go to **Project Settings**
2. Copy **Project API Key** (starts with `phc_`)

### Step 3 — Add to backend .env
```
POSTHOG_API_KEY=phc_your_key_here
POSTHOG_HOST=https://app.posthog.com
```

### Step 4 — Add to frontend .env
Create file `frontend/.env`:
```
VITE_POSTHOG_KEY=phc_your_key_here
VITE_POSTHOG_HOST=https://app.posthog.com
```

Restart both servers.
✅ PostHog will track: logins, job applications, page views!

---

## ✅ Quick Check

After setup, backend terminal should show:
```
✅ PostHog analytics initialized
🚀 Server running on port 5000
✅ MongoDB Connected
```

Google login should redirect properly without "invalid_client" error.
