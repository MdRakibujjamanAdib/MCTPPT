// Google Drive API configuration
const CLIENT_ID = (import.meta as any).env.VITE_GOOGLE_CLIENT_ID || "";
const API_KEY = (import.meta as any).env.VITE_GOOGLE_API_KEY || "";
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

let gapiInited = false;
let gisInited = false;
let tokenClient: any;

// Initialize Google API client
export const initGoogleDrive = () => {
  return new Promise<void>((resolve, reject) => {
    // Check if credentials are configured
    if (!CLIENT_ID || !API_KEY) {
      reject(new Error("Google Drive API credentials not configured. Please add VITE_GOOGLE_CLIENT_ID and VITE_GOOGLE_API_KEY to your .env file."));
      return;
    }

    // Load the Google API script
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      (window as any).gapi.load('client', async () => {
        try {
          await (window as any).gapi.client.init({
            apiKey: API_KEY,
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
          });
          gapiInited = true;
          if (gisInited) resolve();
        } catch (error) {
          reject(error);
        }
      });
    };
    script.onerror = () => reject(new Error("Failed to load Google API script"));
    document.body.appendChild(script);

    // Load Google Identity Services
    const gisScript = document.createElement('script');
    gisScript.src = 'https://accounts.google.com/gsi/client';
    gisScript.async = true;
    gisScript.defer = true;
    gisScript.onload = () => {
      try {
        tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: '', // Will be set per request
          ux_mode: 'popup',
        });
        gisInited = true;
        if (gapiInited) resolve();
      } catch (error) {
        reject(error);
      }
    };
    gisScript.onerror = () => reject(new Error("Failed to load Google Identity Services script"));
    document.body.appendChild(gisScript);
  });
};

// Request authorization from user
const getAccessToken = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    tokenClient.callback = (response: any) => {
      if (response.error !== undefined) {
        reject(response);
      } else {
        resolve(response.access_token);
      }
    };

    if ((window as any).gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  });
};

// Upload PowerPoint to Google Drive
export const uploadToGoogleDrive = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> => {
  if (!gapiInited || !gisInited) {
    throw new Error("Google Drive API not initialized. Please wait and try again.");
  }

  // Get access token
  await getAccessToken();

  const metadata = {
    name: file.name,
    mimeType: file.type,
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        const progress = (e.loaded / e.total) * 100;
        onProgress(progress);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        const response = JSON.parse(xhr.responseText);
        // Make file publicly accessible
        makeFilePublic(response.id).then(() => {
          const fileUrl = `https://drive.google.com/file/d/${response.id}/view`;
          resolve(fileUrl);
        }).catch(reject);
      } else {
        reject(new Error(`Upload failed: ${xhr.statusText}`));
      }
    };

    xhr.onerror = () => reject(new Error('Upload failed'));

    xhr.open('POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart');
    xhr.setRequestHeader('Authorization', `Bearer ${(window as any).gapi.client.getToken().access_token}`);
    xhr.send(form);
  });
};

// Make the file publicly accessible
const makeFilePublic = async (fileId: string): Promise<void> => {
  await (window as any).gapi.client.drive.permissions.create({
    fileId: fileId,
    resource: {
      role: 'reader',
      type: 'anyone',
    },
  });
};

// Get file direct download link
export const getDirectDownloadLink = (fileId: string): string => {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
};
