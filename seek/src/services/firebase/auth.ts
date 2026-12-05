import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { emulatorHost, firebaseApp } from './firebase';
let connected = false;
let pending: Promise<string> | null = null;
export async function ensureUser(): Promise<string> {
  if (!firebaseApp) throw new Error('Firebase is not configured.');
  const auth = getAuth(firebaseApp);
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
