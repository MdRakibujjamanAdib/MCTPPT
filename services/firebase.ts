import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getDatabase, 
  ref, 
  push, 
  set, 
  update, 
  onValue, 
  query, 
  orderByChild, 
  equalTo,
  get,
  remove,
  Database 
} from 'firebase/database';
import { 
  getStorage, 
  ref as storageRef, 
  uploadBytes, 
  getDownloadURL, 
  uploadBytesResumable,
  FirebaseStorage 
} from 'firebase/storage';
import { getAuth, Auth } from 'firebase/auth';

// Configuration provided by user
const firebaseConfig = {
  apiKey: "AIzaSyCfhOXABbFIbVG9e8I6GMSR9VgQlyAwCKQ",
  authDomain: "mct-ppt.firebaseapp.com",
  projectId: "mct-ppt",
  storageBucket: "mct-ppt.firebasestorage.app",
  messagingSenderId: "783578232850",
  appId: "1:783578232850:web:441bd149f470033ccb40cb",
  measurementId: "G-N4Q4FVG4MF"
};

let app: FirebaseApp;
let db: Database;
let storage: FirebaseStorage;
let firebaseAuth: Auth;

// Initialize Firebase
// We check if apps are already initialized to prevent hot-reload errors in development
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize services
db = getDatabase(app);
storage = getStorage(app);
firebaseAuth = getAuth(app);

// Configuration is now hardcoded, so it is always configured
const isConfigured = true;

export { db, storage, firebaseAuth, isConfigured };

export const uploadSlideImage = async (
  file: File, 
  sessionId: string, 
  onProgress?: (progress: number) => void
): Promise<string> => {
  if (!storage) throw new Error("Firebase Storage not initialized");
  const uniqueName = `${sessionId}/${Date.now()}-${file.name}`;
  const imageRef = storageRef(storage, `slides/${uniqueName}`);
  
  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(imageRef, file);
    
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        if (onProgress) onProgress(progress);
      },
      (error) => reject(error),
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        resolve(url);
      }
    );
  });
};

export const uploadPowerPoint = async (
  file: File, 
  userId: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  // Since Firebase Storage isn't available, we'll store PPT metadata in Database
  // and return a data URL for now
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const progress = (event.loaded / event.total) * 100;
        onProgress(progress);
      }
    };
    
    reader.onload = () => {
      if (onProgress) onProgress(100);
      // Return file metadata as we can't store large files in Realtime DB
      resolve(file.name); // Just return filename for now
    };
    
    reader.onerror = () => reject(new Error("Failed to read file"));
    
    reader.readAsDataURL(file);
  });
};

export const createSession = async (
  title: string, 
  slides: { url: string, order: number }[], 
  userId: string, 
  customId: string,
  slug?: string,
  totalSlides?: number
) => {
  if (!db) throw new Error("Firebase Database not initialized");
  const sessionsRef = ref(db, 'sessions');
  const newSessionRef = push(sessionsRef);
  
  const sessionData = {
    id: newSessionRef.key,
    userId,
    customId,
    title,
    currentSlideIndex: 0,
    totalSlides: totalSlides || slides.length,
    slides,
    slug: slug || null,
    createdAt: Date.now(),
    status: 'active'
  };

  await set(newSessionRef, sessionData);
  return newSessionRef.key;
};

export const updateSlideIndex = async (sessionId: string, newIndex: number) => {
  if (!db) throw new Error("Firebase Database not initialized");
  console.log('Firebase: Updating session', sessionId, 'to index', newIndex);
  const updates: any = {};
  updates[`/sessions/${sessionId}/currentSlideIndex`] = newIndex;
  await update(ref(db), updates);
  console.log('Firebase: Update complete');
};

export const subscribeToSession = (sessionId: string, callback: (data: any) => void) => {
  if (!db) return () => {};
  const sessionRef = ref(db, `sessions/${sessionId}`);
  const unsubscribe = onValue(sessionRef, (snapshot) => {
    const data = snapshot.val();
    callback(data);
  });
  return unsubscribe;
};

// New function to fetch user's sessions
export const subscribeToUserSessions = (userId: string, callback: (sessions: any[]) => void) => {
  if (!db) return () => {};
  // In a real production app with millions of records, you'd use a query or index.
  // For this scale, client-side filtering or a simple query is fine.
  const sessionsQuery = query(ref(db, 'sessions'), orderByChild('userId'), equalTo(userId));
  
  const unsubscribe = onValue(sessionsQuery, (snapshot) => {
    const data = snapshot.val();
    if (!data) {
      callback([]);
      return;
    }
    const list = Object.values(data);
    callback(list);
  });
  return unsubscribe;
}

export const checkSlugAvailability = async (slug: string): Promise<boolean> => {
  if (!db) throw new Error("Firebase Database not initialized");
  try {
    const slugRef = ref(db, `slugs/${slug}`);
    const snapshot = await get(slugRef);
    // Returns true if slug is available (doesn't exist)
    return !snapshot.exists();
  } catch (error) {
    console.error('Error checking slug availability:', error);
    throw error;
  }
}

export const deleteSession = async (sessionId: string, slug?: string): Promise<void> => {
  if (!db) throw new Error("Firebase Database not initialized");
  try {
    // Delete session
    const sessionRef = ref(db, `sessions/${sessionId}`);
    await remove(sessionRef);
    
    // Delete slug mapping if it exists
    if (slug) {
      const slugRef = ref(db, `slugs/${slug}`);
      await remove(slugRef);
    }
    
    console.log('Session deleted:', sessionId);
  } catch (error) {
    console.error('Error deleting session:', error);
    throw error;
  }
}

export const saveSlugMapping = async (slug: string, sessionId: string, userId: string): Promise<void> => {
  if (!db) throw new Error("Firebase Database not initialized");
  try {
    const slugRef = ref(db, `slugs/${slug}`);
    await set(slugRef, {
      sessionId,
      userId,
      createdAt: Date.now()
    });
    console.log('Slug mapping saved:', slug, '->', sessionId);
  } catch (error) {
    console.error('Error saving slug mapping:', error);
    throw error;
  }
}