import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/services/firebase/firebase';
import { ensureUser } from '@/services/firebase/auth';
export { emulatorHost } from '@/services/firebase/firebase';
export type FacilityHours = { id: string; name: string; hours: string };
export function watchFacilityHours(
  locationIds: string[], onData: (rows: FacilityHours[]) => void, onError: () => void,
) {
  if (!db) { onError(); return () => {}; }
  const store = db;
  let active = true;
  let unsubscribe: (() => void) | undefined;
  void ensureUser().then(() => {
    if (!active) return;
    const filter = query(collection(store, 'facilities'), where('locationId', 'in', locationIds));
    unsubscribe = onSnapshot(filter, snapshot => {
      const rows = snapshot.docs.map(doc => ({ id: doc.id, name: String(doc.get('name')), hours: String(doc.get('hours')) }));
      onData(rows.sort((a, b) => a.name.localeCompare(b.name)));
    }, onError);
  }).catch(() => { if (active) onError(); });
  return () => { active = false; unsubscribe?.(); };
}
