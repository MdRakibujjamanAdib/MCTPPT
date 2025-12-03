# Google Drive & Picker API Setup

## Enable Required APIs

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project: **mct-ppt**
3. Navigate to **APIs & Services** > **Library**
4. Enable these APIs:
   - **Google Drive API**
   - **Google Slides API**  
   - **Google Picker API**

## OAuth Credentials

The credentials are already configured in your `.env` file:
- **Client ID**: `783578232850-q6ub1vedqdk312mverlfhds1k0ce89ti.apps.googleusercontent.com`
- **API Key**: `AIzaSyDhRAISOKtm5bNvnIOphYm-zYkbXvRykHQ`
- **App ID**: `783578232850`

## Configure OAuth Consent Screen

1. Go to **APIs & Services** > **OAuth consent screen**
2. Add required scopes:
   - `https://www.googleapis.com/auth/drive.readonly`
   - `https://www.googleapis.com/auth/presentations.readonly`
3. Add test users (your email) if app is in testing mode

## Authorized Origins

Make sure `http://localhost:3000` is added to:
- **Authorized JavaScript origins**

## How It Works

Users can now:
1. Click **"Pick from Google Drive"** button
2. Browse their Google Drive presentations
3. Select a Google Slides file
4. App automatically:
   - Extracts presentation name
   - Gets presentation URL
   - Counts total slides via API
   - Fills all fields automatically

Much easier than manual URL pasting!

## Prerequisites
You need a Google Cloud Project with Drive API enabled.

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Note your project name

## Step 2: Enable Google Drive API

1. In Google Cloud Console, go to **APIs & Services** > **Library**
2. Search for "Google Drive API"
3. Click **Enable**

## Step 3: Create API Credentials

### API Key (for public access)

1. Go to **APIs & Services** > **Credentials**
2. Click **+ CREATE CREDENTIALS** > **API Key**
3. Copy the API key
4. (Optional) Click **Restrict Key** and limit to Google Drive API

### OAuth 2.0 Client ID (for user authentication)

1. Go to **APIs & Services** > **Credentials**
2. Click **+ CREATE CREDENTIALS** > **OAuth client ID**
3. If prompted, configure OAuth consent screen:
   - User Type: **External**
   - App name: `SlideCast`
   - User support email: your email
   - Developer contact: your email
   - Scopes: Add `../auth/drive.file` scope
4. Application type: **Web application**
5. Name: `SlideCast Web Client`
6. Authorized JavaScript origins:
   - `http://localhost:5173` (for development)
   - Add your production domain when deploying
7. Click **CREATE**
8. Copy the **Client ID**

## Step 4: Configure Environment Variables

Create a `.env` file in your project root:

```env
VITE_GOOGLE_CLIENT_ID=your-client-id-here.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=your-api-key-here
```

Replace the values with your actual credentials from Step 3.

## Step 5: Run the Application

```powershell
npm run dev
```

## How It Works

1. User selects PowerPoint file
2. App requests Google Drive authorization (first time only)
3. File uploads to user's Google Drive with progress tracking
4. File is made publicly accessible
5. Google Drive link is stored in Firebase Realtime Database
6. Viewers can access the presentation via the shared link

## Security Notes

- Files are uploaded to the user's own Google Drive
- Files are automatically shared as "anyone with link can view"
- API Key should be restricted to Google Drive API only
- OAuth consent screen should be configured properly for production
