import { isFacility, isNotice } from './catalogValidation';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { emulatorHost, firebaseConfigured, firebaseSession } from '@/services/firebase';
import type { Facility, Notice } from '../types';

export { emulatorHost };
export const catalogConfigured = firebaseConfigured;

export async function catalogSession() {
  const current = firebaseSession();
  await current.auth.authStateReady();
  if (!current.auth.currentUser) await signInAnonymously(current.auth);
  return current;
}
export function subscribeCatalog(onFacilities: (rows: Facility[]) => void, onNotices: (rows: Notice[]) => void, onError: () => void) {
  let active = true;
  let subscriptions: (() => void)[] = [];
  let stopAuth = () => {};
  const stopReading = () => { subscriptions.forEach(stop => stop()); subscriptions = []; };
  try {
    const { auth, db } = firebaseSession();
    stopAuth = onAuthStateChanged(auth, user => {
      stopReading();
      if (!active) return;
      if (!user) { signInAnonymously(auth).catch(() => { if (active) onError(); }); return; }
      subscriptions.push(onSnapshot(collection(db, 'facilities'), snapshot => {
        const rows = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Facility[];
        if (!rows.every(isFacility)) { onError(); return; }
        onFacilities(rows);
      }, onError));
      subscriptions.push(onSnapshot(collection(db, 'announcements'), snapshot => {
        const rows = snapshot.docs.map(doc => {
          const data = doc.data();
          return { ...data, id: doc.id, date: typeof data.date === 'string' ? data.date : data.date?.toDate?.().toISOString().slice(0,10) };
        }) as Notice[];
        if (!rows.every(isNotice)) { onError(); return; }
        onNotices(rows.sort((a,b) => b.date.localeCompare(a.date)));
      }, onError));
    });
  } catch { onError(); }
  return () => { active = false; stopReading(); stopAuth(); };
}
