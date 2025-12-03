import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut, updateProfile } from 'firebase/auth';
import { ref, set, get } from 'firebase/database';
import { firebaseAuth, db } from './firebase';

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.readonly');
googleProvider.addScope('https://www.googleapis.com/auth/presentations.readonly');

export const registerUser = async (customId: string, email: string, pass: string) => {
  // Validate format: XXX-XX-XXX
  if (!/^\d{3}-\d{2}-\d{3}$/.test(customId)) {
    throw new Error("ID must be in format XXX-XX-XXX (e.g., 241-40-067)");
  }
  
  // 1. Check if ID is already taken
  const idRef = ref(db, `id_mapping/${customId}`);
  const idSnapshot = await get(idRef);
  if (idSnapshot.exists()) {
    throw new Error("This 10-digit ID is already in use.");
  }

  // 2. Create Auth User
  const userCredential = await createUserWithEmailAndPassword(firebaseAuth, email, pass);
  const user = userCredential.user;

  // 3. Save Mapping (ID -> Email) and User Data
  await set(ref(db, `id_mapping/${customId}`), {
    email: email,
    uid: user.uid
  });

  await set(ref(db, `users/${user.uid}`), {
    email: email,
    customId: customId,
    createdAt: Date.now()
  });

  // 4. Update display name for easy access
  await updateProfile(user, { displayName: customId });

  return user;
};

export const loginUser = async (identifier: string, pass: string) => {
  let email = identifier;

  // Check if identifier is in XXX-XX-XXX format
  const isId = /^\d{3}-\d{2}-\d{3}$/.test(identifier);

  if (isId) {
    // Look up email associated with ID
    const snapshot = await get(ref(db, `id_mapping/${identifier}`));
    if (snapshot.exists()) {
      email = snapshot.val().email;
    } else {
      throw new Error("ID not found.");
    }
  }

  // Login with resolved email
  return await signInWithEmailAndPassword(firebaseAuth, email, pass);
};

export const logoutUser = async () => {
  return await signOut(firebaseAuth);
};

export const getCurrentUserData = async (uid: string) => {
    const snapshot = await get(ref(db, `users/${uid}`));
    return snapshot.val();
};

export const getGoogleAccessToken = () => {
  return sessionStorage.getItem('google_access_token');
};

export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(firebaseAuth, googleProvider);
    const user = result.user;
    
    // Check if user exists in database
    const userSnapshot = await get(ref(db, `users/${user.uid}`));
    
    if (!userSnapshot.exists()) {
      // First time Google login - create user profile
      // Generate a student ID format from email or use timestamp
      const emailPrefix = user.email?.split('@')[0] || 'user';
      const customId = `${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}`;
      
      await set(ref(db, `users/${user.uid}`), {
        email: user.email,
        customId: customId,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: Date.now(),
        authProvider: 'google'
      });
      
      await set(ref(db, `id_mapping/${customId}`), {
        email: user.email,
        uid: user.uid
      });
      
      // Update display name to student ID
      await updateProfile(user, { displayName: customId });
    }
    
    // Get or refresh access token for Google APIs
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;
    
    if (accessToken) {
      // Store token for later use with Google APIs
      sessionStorage.setItem('google_access_token', accessToken);
    }
    
    return user;
  } catch (error: any) {
    console.error('Google sign-in error:', error);
    throw new Error(error.message || 'Failed to sign in with Google');
  }
};