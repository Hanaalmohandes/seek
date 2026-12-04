import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore } from 'firebase-admin/firestore';
import { deliverAnnouncement, sendExpo } from './pushDelivery.mjs';

export const notifyFacilityDevices = onDocumentCreated(
  { document: 'announcements/{id}', retry: true, timeoutSeconds: 120 },
  async event => {
    const notice = event.data?.data();
    if (process.env.FUNCTIONS_EMULATOR === 'true' || !notice?.notify ||
        !notice.en?.title || !notice.en?.body || !notice.facilityId) return;
    await deliverAnnouncement({ db: getFirestore(), id: event.params.id, notice, send: sendExpo });
  },
);
