import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
// Class-project push pipeline. Publish a NEW document to send an alert.
// Firebase triggers are at-least-once. A delivery record suppresses repeat events.
export const notifyFacilityDevices = onDocumentCreated(
  { document: 'announcements/{id}', region: 'europe-west1', retry: false },
  async (event) => {
    const a = event.data?.data();
    if (
      process.env.FUNCTIONS_EMULATOR === 'true' ||
      !a?.notify ||
      !a?.en?.title ||
      !a?.en?.body ||
      !a.facilityId
    )
      return;
    const db = getFirestore();
    const log = db.collection('notificationDeliveries').doc(event.params.id);
    try {
      await log.create({
        status: 'sending',
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (e) {
      if (e.code === 6) return;
      throw e;
    }
    try {
      const tokens = await db.collection('pushTokens').where('enabled', '==', true).get();
      const recipients = tokens.docs;
      const ticketIds = [];
      let rejected = 0;
      for (let start = 0; start < recipients.length; start += 100) {
        const batch = recipients.slice(start, start + 100);
        const messages = batch.map((d) => {
          const t = d.data();
          const ar = t.language === 'ar' && a.ar?.title && a.ar?.body;
          return {
            to: t.token,
            title: ar ? a.ar.title : a.en.title,
            body: (ar ? a.ar.body : a.en.body).slice(0, 180),
            sound: 'default',
            channelId: 'announcements',
            data: { announcementId: event.params.id, facilityId: a.facilityId },
          };
        });
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(messages),
        });
        if (!response.ok) throw new Error(`Expo push HTTP ${response.status}`);
        const result = await response.json();
        if (!Array.isArray(result.data) || result.data.length !== batch.length)
          throw new Error('Unexpected push service response');
        for (let i = 0; i < result.data.length; i++) {
          const ticket = result.data[i];
          if (ticket.status === 'ok') ticketIds.push(ticket.id);
          else {
            rejected++;
            if (ticket.details?.error === 'DeviceNotRegistered') await batch[i].ref.delete();
          }
        }
      }
      await log.update({
        status: rejected ? 'rejected-tickets' : 'submitted',
        rejected,
        ticketIds,
        finishedAt: FieldValue.serverTimestamp(),
      });
      // A ticket means Expo accepted the message, not that the phone received it.
      // Production follow-up: poll receipts, retry transient failures and prune stale tokens.
    } catch (e) {
      await log.update({
        status: 'failed',
        error: String(e.message),
        finishedAt: FieldValue.serverTimestamp(),
      });
      throw e;
    }
  }
);
