# Firebase Setup Guide

## 1. Realtime Database Rules

### Fixing Permission Errors

The permission error during signup occurs because Firebase Realtime Database has default security rules that prevent unauthenticated writes.

#### Option 1: Update Rules via Firebase Console (Recommended)

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **mct-ppt**
3. Navigate to **Realtime Database** > **Rules**
4. Replace the existing rules with the content from `database.rules.json`
5. Click **Publish**

### Option 2: Update Rules via Firebase CLI

```powershell
# Install Firebase CLI if not already installed
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init database

# Deploy the rules
firebase deploy --only database
```

## Database Rules Explanation

The rules in `database.rules.json` allow:

- **id_mapping**: Anyone can write to create a new ID (if it doesn't exist), preventing duplicates. Only the owner can update their own ID mapping.
- **users**: Anyone can read user data (needed for session lookups), but only authenticated users can write their own data
- **sessions**: Anyone can read sessions (for viewers), but only authenticated users can create/update them

## Security Notes

- New users can register without authentication (required for signup)
- ID mappings are protected from being overwritten once created
- Users can only modify their own user data after authentication
- Session data is publicly readable for the viewer feature

---

## 2. Firebase Storage Rules

### Update Storage Rules via Firebase Console

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **mct-ppt**
3. Navigate to **Storage** > **Rules**
4. Replace the existing rules with the content from `storage-rules.txt`
5. Click **Publish**

### Fix CORS Issues (404 on File Upload)

Firebase Storage requires CORS configuration to allow uploads from web apps.

#### Option 1: Using Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select project **mct-ppt**
3. Open **Cloud Shell** (icon at top right)
4. Run these commands:

```bash
# Create cors.json file
cat > cors.json << 'EOF'
[
  {
    "origin": ["*"],
    "method": ["GET", "HEAD", "PUT", "POST", "DELETE"],
    "maxAgeSeconds": 3600
  }
]
EOF

# Apply CORS configuration to your bucket
gsutil cors set cors.json gs://mct-ppt.firebasestorage.app
```

#### Option 2: Using gsutil locally

If you have Google Cloud SDK installed:

```powershell
# Apply CORS configuration
gsutil cors set cors.json gs://mct-ppt.firebasestorage.app
```

After applying CORS configuration, file uploads should work without 404 errors.
