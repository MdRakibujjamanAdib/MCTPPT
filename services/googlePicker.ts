// Google Picker API for selecting files from Google Drive
import { getGoogleAccessToken } from './auth';

const CLIENT_ID = (import.meta as any).env.VITE_GOOGLE_CLIENT_ID || "";
const API_KEY = (import.meta as any).env.VITE_GOOGLE_API_KEY || "";
const APP_ID = (import.meta as any).env.VITE_GOOGLE_APP_ID || "";

let pickerApiLoaded = false;
let oauthToken: string | null = null;

// Load Google Picker API
export const loadPicker = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (pickerApiLoaded) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      (window as any).gapi.load('picker', {
        callback: () => {
          pickerApiLoaded = true;
          resolve();
        },
        onerror: reject
      });
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Get OAuth token
const getOAuthToken = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    // First check if we have a token from Google Sign-In
    const storedToken = getGoogleAccessToken();
    if (storedToken) {
      oauthToken = storedToken;
      resolve(storedToken);
      return;
    }

    if (!CLIENT_ID) {
      reject(new Error("Google Client ID not configured"));
      return;
    }

    const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/presentations.readonly',
      callback: (response: any) => {
        if (response.error) {
          reject(response);
        } else {
          oauthToken = response.access_token;
          resolve(response.access_token);
        }
      },
    });

    tokenClient.requestAccessToken();
  });
};

// Open Google Picker to select a presentation
export const openGooglePicker = async (): Promise<{ id: string; name: string; url: string } | null> => {
  if (!pickerApiLoaded) {
    await loadPicker();
  }

  if (!oauthToken) {
    oauthToken = await getOAuthToken();
  }

  return new Promise((resolve) => {
    const view = new (window as any).google.picker.DocsView((window as any).google.picker.ViewId.PRESENTATIONS)
      .setIncludeFolders(false)
      .setMimeTypes('application/vnd.google-apps.presentation');

    const picker = new (window as any).google.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(oauthToken!)
      .setDeveloperKey(API_KEY)
      .setAppId(APP_ID)
      .setTitle('Select a Google Slides Presentation')
      .setCallback((data: any) => {
        if (data.action === (window as any).google.picker.Action.PICKED) {
          const doc = data.docs[0];
          resolve({
            id: doc.id,
            name: doc.name,
            url: doc.url
          });
        } else if (data.action === (window as any).google.picker.Action.CANCEL) {
          resolve(null);
        }
      })
      .build();

    picker.setVisible(true);
  });
};

// Get slide count and slide IDs from Google Slides API
export const getSlideData = async (presentationId: string): Promise<{ count: number; slideIds: string[] }> => {
  if (!oauthToken) {
    oauthToken = await getOAuthToken();
  }

  try {
    const response = await fetch(
      `https://slides.googleapis.com/v1/presentations/${presentationId}`,
      {
        headers: {
          Authorization: `Bearer ${oauthToken}`,
        },
      }
    );

    if (!response.ok) throw new Error('Failed to fetch presentation');

    const data = await response.json();
    const slideIds = data.slides ? data.slides.map((slide: any) => slide.objectId) : [];
    return {
      count: slideIds.length,
      slideIds: slideIds
    };
  } catch (error) {
    console.error('Error getting slide data:', error);
    return { count: 1, slideIds: [] };
  }
};

// Get slide thumbnail URLs
export const getSlideThumbnails = async (presentationId: string): Promise<string[]> => {
  if (!oauthToken) {
    oauthToken = await getOAuthToken();
  }

  try {
    // First get slide data to know how many slides and their IDs
    const response = await fetch(
      `https://slides.googleapis.com/v1/presentations/${presentationId}`,
      {
        headers: {
          Authorization: `Bearer ${oauthToken}`,
        },
      }
    );

    if (!response.ok) throw new Error('Failed to fetch presentation');

    const data = await response.json();
    const slides = data.slides || [];
    
    // Use Slides API to get thumbnails with proper authorization
    const thumbnailPromises = slides.map(async (slide: any) => {
      try {
        const thumbResponse = await fetch(
          `https://slides.googleapis.com/v1/presentations/${presentationId}/pages/${slide.objectId}/thumbnail?thumbnailProperties.thumbnailSize=LARGE`,
          {
            headers: {
              Authorization: `Bearer ${oauthToken}`,
            },
          }
        );
        
        if (thumbResponse.ok) {
          const thumbData = await thumbResponse.json();
          return thumbData.contentUrl;
        }
        
        // Fallback: Try direct export URL (may require public access)
        return `https://docs.google.com/presentation/d/${presentationId}/export/png?id=${presentationId}&pageid=${slide.objectId}`;
      } catch (err) {
        console.error(`Failed to get thumbnail for slide ${slide.objectId}`, err);
        return `https://docs.google.com/presentation/d/${presentationId}/export/png?id=${presentationId}&pageid=${slide.objectId}`;
      }
    });

    return await Promise.all(thumbnailPromises);
  } catch (error) {
    console.error('Error getting slide thumbnails:', error);
    throw error;
  }
};

// Legacy function for backward compatibility
export const getSlideCount = async (presentationId: string): Promise<number> => {
  const data = await getSlideData(presentationId);
  return data.count;
};
