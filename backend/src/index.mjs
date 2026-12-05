import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { changeLecture } from './lectures.mjs';

initializeApp();

export const updateLecture = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to change your schedule.');
  return changeLecture(getFirestore(), request.auth.uid, request.data);
});

export const announceFacilityUpdate = onDocumentCreated(
  { document: 'announcements/{id}', retry: true },
  async event => {
    const notice = event.data?.data();
    if (!notice?.notify || process.env.FUNCTIONS_EMULATOR === 'true') return;
    // Devices that opt in subscribe to this campus-wide topic. No private account data is included.
    // A stable notification identifier allows redeliveries to replace the displayed notification.
    const id = event.params.id;
    const tag = 'seek-' + event.data.createTime.toMillis() + '-' + id.slice(0, 24);
    await getMessaging().send({
      topic: 'seek-campus-announcements',
      notification: { title: notice.en.title, body: notice.en.body },
      data: { announcementId: id, facilityId: notice.facilityId },
      android: { notification: { tag } },
      apns: { headers: { 'apns-collapse-id': Buffer.from(tag).toString('base64url').slice(0, 64) } },
    });
  }
);

export { notifyFacilityDevices } from './facilityPush.mjs';

export { facilityCrowd } from './facilityCrowd.mjs';
