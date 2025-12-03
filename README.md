# SlidesCast - Google Slides Remote Presenter

A modern web app for remotely controlling Google Slides presentations with custom URL slugs.

## Features

- 📱 Remote control from any device
- 🔗 Custom URL slugs (e.g., `yoursite.com/#/my-presentation`)
- 🎨 Modern dark UI
- 🔐 Google OAuth authentication
- 🔄 Real-time synchronization
- 📊 Google Slides integration

## Deploy to Vercel

### Prerequisites

1. **Google Cloud Project** with:
   - Google Slides API enabled
   - Google Drive API enabled
   - Google Picker API enabled
   - OAuth 2.0 credentials configured

2. **Firebase project** with:
   - Realtime Database
   - Authentication (Email/Password + Google)

### Environment Variables

Create a `.env` file with:

```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id
VITE_GOOGLE_API_KEY=your-google-api-key
VITE_GOOGLE_APP_ID=your-google-app-id
```

### Deploy Steps

1. **Install Vercel CLI:**
```bash
npm i -g vercel
```

2. **Deploy:**
```bash
vercel
```

3. **Add environment variables** in Vercel Dashboard:
   - Go to your project → Settings → Environment Variables
   - Add the three `VITE_*` variables
   - Redeploy

### Google OAuth Setup

Add your Vercel domain to authorized origins:
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **APIs & Services → Credentials**
3. Edit your OAuth 2.0 Client ID
4. Add authorized JavaScript origins:
   - `https://your-vercel-domain.vercel.app`
5. Add authorized redirect URIs:
   - `https://your-vercel-domain.vercel.app`

### Firebase Database Rules

Update your Firebase Realtime Database rules:

```json
{
  "rules": {
    "sessions": {
      ".read": "auth != null",
      ".write": "auth != null",
      "$sessionId": {
        ".read": true,
        ".write": "auth != null"
      }
    },
    "users": {
      ".read": "auth != null",
      ".write": "auth != null",
      "$uid": {
        ".read": "auth != null",
        ".write": "$uid === auth.uid"
      }
    },
    "id_mapping": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "slugs": {
      ".read": true,
      ".write": "auth != null"
    }
  }
}
```

## Run Locally

**Prerequisites:** Node.js 18+

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` file with your credentials

3. Run the app:
   ```bash
   npm run dev
   ```

## Tech Stack

- React 19 + TypeScript
- Vite
- Firebase (Auth + Realtime Database)
- Google APIs (Slides, Drive, Picker)
- React Router (Hash-based routing)
- Tailwind CSS

## How It Works

1. **Authentication**: Users sign up with email/password or Google OAuth
2. **Create Presentation**: Upload Google Slides via Drive Picker or URL
3. **Custom Slug**: Auto-generated from title, editable (e.g., "my-awesome-talk")
4. **Remote Control**: Open remote on phone, viewer on projector
5. **Real-time Sync**: Firebase syncs slide changes instantly
6. **Share**: Share custom URL like `yoursite.com/#/my-awesome-talk`

## Routing

The app uses **hash-based routing** (`HashRouter`) for Vercel compatibility:
- ✅ Works: `yoursite.com/#/my-slug`
- ✅ Direct links work on refresh
- ✅ No server-side redirects needed

The `vercel.json` ensures all routes serve `index.html`.

## License

MIT
