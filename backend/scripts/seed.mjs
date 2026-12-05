import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import samples from '../seed/campus-samples.json' with { type: 'json' };

// Seed sample data only into the local emulator. Existing documents are retained.
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
const app = initializeApp({ projectId: 'demo-seek' }, 'seek-local-seed');
const db = getFirestore(app);
const rows = [
  ...samples.facilities.map(({id, ...data}) => [db.doc('facilities/' + id), data]),
  ...samples.announcements.map(({id, ...data}) => [
    db.doc('announcements/' + id),
    { ...data, date: Timestamp.fromDate(new Date(data.date + 'T00:00:00Z')), notify: false },
  ]),
];
try {
  const count = await db.runTransaction(async tx => {
    const current = await tx.getAll(...rows.map(([ref]) => ref));
    let added = 0;
    rows.forEach(([ref, data], i) => {
      if (!current[i].exists) { tx.create(ref, data); added++; }
      else if (data.amenities && current[i].get('amenities') === undefined) {
        tx.update(ref, {amenities:data.amenities});
      }
    });
    return added;
  });
  console.log('Local sample documents added:', count);
} finally { await deleteApp(app); }
