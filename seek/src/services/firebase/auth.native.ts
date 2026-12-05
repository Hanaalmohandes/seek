import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  connectAuthEmulator,
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  signInAnonymously,
} from 'firebase/auth';
import { emulatorHost, firebaseApp } from './firebase';
function authInstance() {
  if (!firebaseApp) throw new Error('Firebase is not configured.');
  try {
    return initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/already-initialized') return getAuth(firebaseApp);
    throw error;
  }
}
let connected = false;
let pending: Promise<string> | null = null;
export async function ensureUser(): Promise<string> {
  const auth = authInstance();
  if (!connected && emulatorHost) {
    connectAuthEmulator(auth, 'http://' + emulatorHost + ':9099', { disableWarnings: true });
    connected = true;
  }
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser.uid;
  pending ??= signInAnonymously(auth)
    .then((r) => r.user.uid)
    .finally(() => {
      pending = null;
    });
  return pending;
}
