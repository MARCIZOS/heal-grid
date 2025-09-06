// client/src/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence, connectAuthEmulator } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// import { getStorage } from "firebase/storage"; // only if you’re using Storage

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Validate Firebase configuration
const requiredEnvVars = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_SENDER_ID',
  'VITE_FIREBASE_APP_ID'
];

for (const envVar of requiredEnvVars) {
  if (!import.meta.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

let app;
try {
  console.log('Initializing Firebase with config:', {
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId
  });
  app = initializeApp(firebaseConfig);
} catch (error: any) {
  console.error('Error initializing Firebase:', error);
  throw new Error(`Failed to initialize Firebase: ${error.message}`);
}

export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Firebase configuration for development or production
const setupFirebase = async () => {
  if (import.meta.env.DEV) {
    try {
      console.log('Development mode: Setting up Firebase with emulators...');
      
      // First set up persistence
      await setPersistence(auth, browserLocalPersistence);
      console.log('Firebase Auth persistence configured');

      // Wait a moment for auth to initialize
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Connect to emulators only if VITE_USE_EMULATOR is true
      if (import.meta.env.VITE_USE_EMULATOR === 'true') {
        connectAuthEmulator(auth, 'http://127.0.0.1:9099');
        const { connectFirestoreEmulator } = await import('firebase/firestore');
        connectFirestoreEmulator(db, '127.0.0.1', 9199);
        console.log('✅ Connected to Firebase emulators');
      } else {
        console.log('Development mode but using production Firebase');
      }
    } catch (error) {
      console.error('Firebase setup error:', error);
      // Don't throw - allow fallback to production
    }
  } else {
    console.log('Production mode: Using production Firebase');
    await setPersistence(auth, browserLocalPersistence);
  }
};



// Call the setup function
setupFirebase().catch(console.error);
