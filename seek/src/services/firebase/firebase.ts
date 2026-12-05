import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
// Demo is an explicit mode. A live connection error never silently becomes demo data.
export const emulatorHost = process.env.EXPO_PUBLIC_SEEK_EMULATOR_HOST;
export const dataMode = emulatorHost
  ? 'emulator'
  : process.env.EXPO_PUBLIC_DATA_MODE === 'firebase'
    ? 'firebase'
    : 'demo';
export const firebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);
const localConfig = { apiKey: 'local-demo-only', projectId: 'demo-seek', appId: '1:123:web:demo' };
const config = emulatorHost ? localConfig : firebaseConfig;
export const firebaseApp =
  dataMode === 'emulator' || (dataMode === 'firebase' && firebaseConfigured)
    ? getApps().some((app) => app.name === '[DEFAULT]')
      ? getApp()
      : initializeApp(config)
    : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;
if (db && emulatorHost) connectFirestoreEmulator(db, emulatorHost, 8080);
export const cacheNamespace =
  'seek.facilities.v2.' + dataMode + '.' + (config.projectId || 'sample') + '.' + (emulatorHost || '');
