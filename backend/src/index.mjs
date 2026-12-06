import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { changeLecture } from './lectures.mjs';

initializeApp();

export const updateLecture = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to change your schedule.');
  return changeLecture(getFirestore(), request.auth.uid, request.data);
});

export { notifyFacilityDevices } from './facilityPush.mjs';
export { facilityCrowd } from './facilityCrowd.mjs';
