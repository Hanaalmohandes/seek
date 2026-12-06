import { isFacility, isNotice } from './catalogValidation';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { validateReport, type Issue } from '../logic';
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
          const iso = (value: unknown) => value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function' ? (value.toDate() as Date).toISOString() : typeof value === 'string' ? value : undefined;
          const { closureStart, closureEnd, ...rest } = data;
          const window = iso(closureStart) && iso(closureEnd) ? { closureStart: iso(closureStart), closureEnd: iso(closureEnd) } : {};
          return { ...rest, ...window, id: doc.id, date: typeof data.date === 'string' ? data.date : data.date?.toDate?.().toISOString().slice(0,10) };
        }) as Notice[];
        if (!rows.every(isNotice)) { onError(); return; }
        onNotices(rows.sort((a,b) => b.date.localeCompare(a.date)));
      }, onError));
    });
  } catch { onError(); }
  return () => { active = false; stopReading(); stopAuth(); };
}

export async function submitIssue(issue: Issue) {
  const error = validateReport(issue);
  if (error) throw new Error(error);
  if (!catalogConfigured) throw new Error('Connect to the campus service to send a report.');
  const { auth, db } = await catalogSession();
  const uid = auth.currentUser!.uid;
  const ref = doc(collection(db, 'reports'));
  await runTransaction(db, async tx => {
    const facility = await tx.get(doc(db, 'facilities', issue.facilityId));
    if (!facility.exists()) throw new Error('Facility unavailable');
    tx.set(ref, { ...issue, message: issue.message.trim(), ownerId: uid, status: 'new', createdAt: serverTimestamp() });
  });
}

export const crowdLevels = ['Quiet', 'Moderate', 'Busy'] as const;
export type CrowdLevel = (typeof crowdLevels)[number];
export type Crowd = { counts: Record<CrowdLevel, number>; own: CrowdLevel | null; latestAgeMs: number | null; expiresInMs: number | null };
export async function fetchCrowd(facilityId: string, level?: CrowdLevel) {
  if (!catalogConfigured) throw new Error('Campus service unavailable');
  const { functions } = await catalogSession();
  const call = httpsCallable<{ facilityId: string; level?: CrowdLevel }, Crowd>(functions, 'facilityCrowd', { timeout: 12000 });
  return (await call(level ? { facilityId, level } : { facilityId })).data;
}
