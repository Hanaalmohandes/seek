import {
  createUserWithEmailAndPassword, deleteUser, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { firebaseSession } from '@/services/firebase';

export type AccountProfile = { name: string; studentId: string; faculty: string; email: string; photoPath?: string };

export async function logIn(email: string, password: string) {
  const { auth } = firebaseSession();
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signUp(fields: Omit<AccountProfile, 'email' | 'photoPath'> & { email: string; password: string }) {
  const { auth, db } = firebaseSession();
  const { user } = await createUserWithEmailAndPassword(auth, fields.email.trim(), fields.password);
  try {
    await updateProfile(user, { displayName: fields.name.trim() });
    await setDoc(doc(db, 'users', user.uid), {
      name: fields.name.trim(), studentId: fields.studentId.trim(), faculty: fields.faculty.trim(), email: user.email,
    });
  } catch (error) {
    await deleteUser(user).catch(() => {});
    throw error;
  }
}

export async function logOut() {
  await signOut(firebaseSession().auth);
}

export async function resetPassword(email: string) {
  await sendPasswordResetEmail(firebaseSession().auth, email.trim());
}

function signedInUid() {
  const user = firebaseSession().auth.currentUser;
  if (!user || user.isAnonymous) throw new Error('Log in first.');
  return user.uid;
}

export async function loadAccountProfile(): Promise<AccountProfile | null> {
  const { db } = firebaseSession();
  const snapshot = await getDoc(doc(db, 'users', signedInUid()));
  return snapshot.exists() ? snapshot.data() as AccountProfile : null;
}

export async function saveAccountProfile(profile: AccountProfile) {
  const { db } = firebaseSession();
  const uid = signedInUid();
  await setDoc(doc(db, 'users', uid), {
    name: profile.name, studentId: profile.studentId, faculty: profile.faculty, email: profile.email,
    ...(profile.photoPath ? { photoPath: profile.photoPath } : {}),
  });
}

export async function loadAccountFavorites(): Promise<string[] | null> {
  const { db } = firebaseSession();
  const snapshot = await getDoc(doc(db, 'users', signedInUid(), 'hub', 'favorites'));
  const ids: unknown = snapshot.exists() ? snapshot.data().ids : null;
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : null;
}

export async function saveAccountFavorites(ids: string[]) {
  const { db } = firebaseSession();
  await setDoc(doc(db, 'users', signedInUid(), 'hub', 'favorites'), { ids });
}

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadAvatar(uri: string) {
  const { storage } = firebaseSession();
  const blob = await (await fetch(uri)).blob();
  const contentType = PHOTO_TYPES.includes(blob.type) ? blob.type : 'image/jpeg';
  if (blob.size > 5 * 1024 * 1024) throw new Error('Choose a photo smaller than 5 MB.');
  const file = ref(storage, 'profilePhotos/' + signedInUid() + '/avatar');
  await uploadBytes(file, blob, { contentType });
  return file.fullPath;
}

export async function avatarUrl(path: string) {
  return getDownloadURL(ref(firebaseSession().storage, path));
}
