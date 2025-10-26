import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';
import Constants from 'expo-constants';

// Helper to read config from environment or Expo extra
const getEnv = (key, fallback = '') => {
  try {
    const extra = (Constants?.expoConfig?.extra) || (Constants?.manifest?.extra) || {};
    if (typeof process !== 'undefined' && process?.env?.[key]) return process.env[key];
    if (extra && Object.prototype.hasOwnProperty.call(extra, key)) return extra[key];
  } catch {}
  return fallback;
};

// Load from environment variables or Expo config extra
const firebaseConfig = {
  apiKey: getEnv('FIREBASE_API_KEY'),
  authDomain: getEnv('FIREBASE_AUTH_DOMAIN'),
  projectId: getEnv('FIREBASE_PROJECT_ID'),
  storageBucket: getEnv('FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnv('FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnv('FIREBASE_APP_ID'),
};

// Initialize Firebase
let app;
try {
  app = initializeApp(firebaseConfig);
} catch (e) {
  // If config is invalid, avoid crashing during development without env values
  console.warn('Firebase not initialized. Provide config to enable auth/database.');
}

// Initialize services
export const auth = app ? getAuth(app) : { currentUser: null, signOut: async () => {} };
export const database = app ? getDatabase(app) : null;
export const firestore = app ? getFirestore(app) : null;

export default app;
