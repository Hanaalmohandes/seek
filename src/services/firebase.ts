import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

import { createAuth } from './firebaseAuth';

export const emulatorHost = process.env.EXPO_PUBLIC_SEEK_EMULATOR_HOST;
export const firebaseConfigured = !!(emulatorHost || process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID);

const APP_NAME = 'seek';
let session: ReturnType<typeof createSession> | undefined;

function createSession() {
  const existing = getApps().find(app => app.name === APP_NAME);
  const app = existing ?? initializeApp(emulatorHost ? {
    apiKey: 'local-demo-only', projectId: 'demo-seek', appId: '1:123:web:demo', storageBucket: 'demo-seek.appspot.com',
  } : {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  }, APP_NAME);
  const auth = existing ? getAuth(app) : createAuth(app);
  const db = getFirestore(app);
  const functions = getFunctions(app, 'us-central1');
  const storage = getStorage(app);
  if (emulatorHost && !existing) {
    connectAuthEmulator(auth, 'http://' + emulatorHost + ':9099', { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
    connectFunctionsEmulator(functions, emulatorHost, 5001);
    connectStorageEmulator(storage, emulatorHost, 9199);
  }
  return { app, auth, db, functions, storage };
}

export function firebaseSession() {
  if (!firebaseConfigured) throw new Error('Firebase is not configured for this build.');
  return session ??= createSession();
}
