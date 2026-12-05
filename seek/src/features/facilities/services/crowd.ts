import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { firebaseApp, emulatorHost } from '@/services/firebase/firebase';
import { ensureUser } from '@/services/firebase/auth';
export const levels = ['Quiet', 'Moderate', 'Busy'] as const;
export type Level = (typeof levels)[number];
export type Crowd = {
  counts: Record<Level, number>;
  own: Level | null;
  latestAgeMs: number | null;
  expiresInMs: number | null;
};
const functions = firebaseApp ? getFunctions(firebaseApp, 'us-central1') : null;
if (functions && emulatorHost) connectFunctionsEmulator(functions, emulatorHost, 5001);
export async function fetchCrowd(facilityId: string, level?: Level) {
  if (!functions) throw new Error('Campus service unavailable');
  await ensureUser();
  const call = httpsCallable<{ facilityId: string; level?: Level }, Crowd>(functions, 'facilityCrowd', {
    timeout: 12000,
  });
  return (await call(level ? { facilityId, level } : { facilityId })).data;
}
