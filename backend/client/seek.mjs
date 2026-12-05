// Copy into the Expo app when wiring providers. Uses the modular Firebase JS SDK.
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, collection, doc, getDoc, setDoc,
  query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator, httpsCallable } from 'firebase/functions';
import { getStorage, connectStorageEmulator, ref, uploadBytes } from 'firebase/storage';

export function createSeekClient(app, { emulatorHost, auth = getAuth(app) } = {}) {
  const db = getFirestore(app);
  const storage = getStorage(app);
  const functions = getFunctions(app, 'us-central1');
  if (emulatorHost) {
    connectAuthEmulator(auth, 'http://' + emulatorHost + ':9099', { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
    connectFunctionsEmulator(functions, emulatorHost, 5001);
    connectStorageEmulator(storage, emulatorHost, 9199);
  }
  const updateLecture = httpsCallable(functions, 'updateLecture');
  const user = () => {
    if (!auth.currentUser) throw new Error('Sign in first.');
    return auth.currentUser.uid;
  };
  const rows = snap => snap.docs.map(row => ({ ...row.data(), id: row.id }));
  return {
    auth, db, storage,
    watchFacilities(onData, onError) {
      return onSnapshot(collection(db, 'facilities'), snap => onData(rows(snap)), onError);
    },
    watchNotices(facilityId, onData, onError) {
      const filters = facilityId ? [where('facilityId', '==', facilityId)] : [];
      const q = query(collection(db, 'announcements'), ...filters, orderBy('date', 'desc'));
      return onSnapshot(q, snap => onData(rows(snap).map(row => ({
        ...row, date: row.date.toDate().toISOString().slice(0, 10),
      }))), onError);
    },
    watchLectures(onData, onError) {
      return onSnapshot(collection(db, 'users', user(), 'lectures'), snap => onData(rows(snap)), onError);
    },
    newLectureId() { return doc(collection(db, 'users', user(), 'lectures')).id; },
    async saveLecture(lecture) {
      user();
      return (await updateLecture({ action: 'save', id: lecture.id, lecture })).data;
    },
    async deleteLecture(id) {
      user();
      return (await updateLecture({ action: 'delete', id })).data;
    },
    async loadProfile() {
      const snap = await getDoc(doc(db, 'users', user()));
      return snap.exists() ? snap.data() : null;
    },
    saveProfile(fields) { return setDoc(doc(db, 'users', user()), fields, { merge: true }); },
    async uploadAvatar(bytes, contentType) {
      const file = ref(storage, 'profilePhotos/' + user() + '/avatar');
      await uploadBytes(file, bytes, { contentType });
      return file.fullPath;
    },
  };
}
