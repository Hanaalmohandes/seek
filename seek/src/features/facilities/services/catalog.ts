import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { cacheNamespace, dataMode, db } from '@/services/firebase/firebase';
import { ensureUser } from '@/services/firebase/auth';
import { facilities as samples, announcements as examples } from '../data/samples';
import { decodeFacility, decodeNotice, newestFirst, validateReport, type Issue } from '../logic';
import type { Facility, Notice } from '../types';

export type Catalog = { facilities: Facility[]; announcements: Notice[] };
export type State = {
  data: Catalog;
  status: 'loading' | 'sample' | 'live' | 'cache' | 'unavailable';
  stamp?: string;
  message?: string;
};
export const initial: State = { data: { facilities: [], announcements: [] }, status: 'loading' };
const key = cacheNamespace + '.catalog';
let cacheWrite = Promise.resolve();
export function watchCatalog(change: (s: State) => void) {
  let active = true;
  let last: State | undefined;
  let failure = '';
  const stops: (() => void)[] = [];
  function emit(s: State) {
    if (active) change(s);
  }
  function offline(message: string) {
    failure = message;
    emit(last ? { ...last, status: 'cache', message } : { ...initial, status: 'unavailable', message });
  }
  if (dataMode === 'demo') {
    emit({ data: { facilities: samples, announcements: newestFirst(examples) }, status: 'sample' });
    return () => {};
  }
  const timer = setTimeout(() => offline('Waiting for the campus service.'), 9000);
  void (async () => {
    try {
      await cacheWrite;
      const raw = await AsyncStorage.getItem(key);
      if (raw && active) {
        const stored = JSON.parse(raw);
        if (!Array.isArray(stored.facilities) || !Array.isArray(stored.announcements)) throw new Error();
        last = {
          data: {
            facilities: stored.facilities.map((f: Facility) => decodeFacility(f.id, f)),
            announcements: newestFirst(stored.announcements.map((a: Notice) => decodeNotice(a.id, a))),
          },
          stamp: stored.stamp,
          status: 'cache',
        };
        emit(last);
      }
    } catch {
      /* A malformed cache is replaced after the next successful read. */
    }
    if (!active) return;
    try {
      if (!db) throw new Error('Configuration');
      await ensureUser();
      if (!active) return;
      let facilities: Facility[] | undefined;
      let announcements: Notice[] | undefined;
      const current = new Set<string>();
      const fail = () => {
        clearTimeout(timer);
        offline('Campus data could not be refreshed. Check your connection and retry.');
      };
      for (const name of ['facilities', 'announcements'] as const) {
        stops.push(
          onSnapshot(
            collection(db, name),
            { includeMetadataChanges: true },
            (snap) => {
              if (!active) return;
              if (snap.metadata.fromCache) {
                current.delete(name);
                if (last) offline('Showing the last saved campus data.');
                return;
              }
              try {
                if (name === 'facilities')
                  facilities = snap.docs
                    .map((d) => decodeFacility(d.id, d.data()))
                    .sort((a, b) => a.name.localeCompare(b.name));
                else announcements = newestFirst(snap.docs.map((d) => decodeNotice(d.id, d.data())));
                current.add(name);
                if (current.size !== 2 || !facilities || !announcements) return;
                clearTimeout(timer);
                failure = '';
                const data = { facilities, announcements };
                const stamp = new Date().toISOString();
                last = { data, stamp, status: 'live' };
                emit(last);
                cacheWrite = cacheWrite
                  .then(() => AsyncStorage.setItem(key, JSON.stringify({ ...data, stamp })))
                  .catch(() => {
                    if (last && last.stamp === stamp && !failure)
                      emit({ ...last, message: 'This device could not save an offline copy.' });
                  });
              } catch {
                current.delete(name);
                fail();
              }
            },
            () => {
              current.delete(name);
              fail();
            }
          )
        );
      }
    } catch {
      clearTimeout(timer);
      offline('Campus service unavailable. Check your connection or Firebase configuration.');
    }
  })();
  return () => {
    active = false;
    clearTimeout(timer);
    stops.forEach((stop) => stop());
  };
}
export async function submitIssue(issue: Issue) {
  const error = validateReport(issue);
  if (error) throw new Error(error);
  if (!db) throw new Error('Connect to the campus service to send a report.');
  const store = db,
    uid = await ensureUser(),
    ref = doc(collection(store, 'reports'));
  await runTransaction(store, async (tx) => {
    const facility = await tx.get(doc(store, 'facilities', issue.facilityId));
    if (!facility.exists()) throw new Error('Facility unavailable');
    tx.set(ref, {
      ...issue,
      message: issue.message.trim(),
      ownerId: uid,
      status: 'new',
      createdAt: serverTimestamp(),
    });
  });
}
