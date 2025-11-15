import { initializeApp } from "firebase/app";
import { initializeAuth, getAuth } from "firebase/auth";
// In React Native, import the RN-specific persistence helper from this path
// @ts-ignore: No type declarations for 'firebase/auth/react-native' in this project
import { getReactNativePersistence } from "firebase/auth/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDatabase } from "firebase/database";
import {
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
} from "firebase/storage";
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
  FIREBASE_DATABASE_URL,
} from '@env';

const firebaseConfig = {
  apiKey: FIREBASE_API_KEY,
  authDomain: FIREBASE_AUTH_DOMAIN,
  databaseURL: FIREBASE_DATABASE_URL,    
  projectId: FIREBASE_PROJECT_ID,
  // NOTE: Storage bucket value often ends with 'appspot.com'; verify correctness in .env
  storageBucket: FIREBASE_STORAGE_BUCKET,
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
  appId: FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

// Ensure we only initialize auth once; fall back to getAuth if already initialized
let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  // If initializeAuth was already called (e.g., Fast Refresh), reuse existing instance
  auth = getAuth(app);
}

const db = getDatabase(app);

const storage = getStorage(app);

export { app, auth, db, storage, storageRef, uploadBytesResumable, getDownloadURL };
