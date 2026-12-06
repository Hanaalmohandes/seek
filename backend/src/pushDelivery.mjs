import { createHash, randomUUID } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';

const tokenPattern = /^(Expo|Exponent)PushToken\[[-a-zA-Z0-9_]+\]$/;
const identity = token => createHash('sha256').update(token).digest('hex');
export async function deliverAnnouncement({ db, id, notice, send, now = () => Date.now() }) {
  const log = db.collection('notificationDeliveries').doc(id);
  const owner = randomUUID();
  const acquired = await db.runTransaction(async tx => {
    const previous = (await tx.get(log)).data();
    if (previous?.status === 'submitted' || previous?.status === 'permanent-failure') return false;
    if (previous?.leaseUntil > now()) throw new Error('Another delivery attempt is still running.');
    tx.set(log, { status: 'sending', owner, leaseUntil: now() + 120000, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return true;
  });
  if (!acquired) return;
  try {
    const tokens = await db.collection('pushTokens').where('enabled', '==', true).get();
    const recipients = tokens.docs.filter(row => tokenPattern.test(row.data().token));
    let retry = false, rejected = 0;
    for (let offset = 0; offset < recipients.length; offset += 100) {
      await db.runTransaction(async tx => {
        const lease = (await tx.get(log)).data();
        if (lease?.owner !== owner) throw new Error('Delivery lease changed.');
        tx.update(log, { leaseUntil: now() + 120000 });
      });
      const candidates = recipients.slice(offset, offset + 100);
      const records = await db.getAll(...candidates.map(row => log.collection('recipients').doc(identity(row.data().token))));
      const batch = candidates.filter((_, index) => !['accepted', 'rejected'].includes(records[index].data()?.status));
      if (!batch.length) continue;
      const messages = batch.map(row => {
        const data = row.data(), ar = data.language === 'ar' && notice.ar?.title && notice.ar?.body;
        return { to: data.token, title: ar ? notice.ar.title : notice.en.title,
          body: (ar ? notice.ar.body : notice.en.body).slice(0,180),
          sound: 'default', channelId: 'announcements',
          data: { announcementId: id, facilityId: notice.facilityId } };
      });
      const result = await send(messages);
      if (!Array.isArray(result) || result.length !== batch.length) throw new Error('Unexpected push service response.');
      for (let index = 0; index < result.length; index++) {
        const ticket = result[index], recipient = batch[index];
        const accepted = ticket.status === 'ok' && typeof ticket.id === 'string' && ticket.id.length > 0;
        const transient = ticket.status !== 'ok' && ticket.details?.error === 'MessageRateExceeded';
        if (transient) retry = true;
        if (!accepted) rejected++;
        await log.collection('recipients').doc(identity(recipient.data().token)).set({
          status: accepted ? 'accepted' : transient ? 'retry' : 'rejected',
          token: recipient.data().token, ticketId: accepted ? ticket.id : null,
          error: accepted ? null : ticket.details?.error ?? ticket.message ?? 'Push rejected',
          updatedAt: FieldValue.serverTimestamp(),
        });
        if (ticket.details?.error === 'DeviceNotRegistered') await recipient.ref.delete();
      }
    }
    if (retry) throw new Error('Some recipients were rate limited. Retry the pending deliveries.');
    await log.update({ status: 'submitted', rejected, leaseUntil: 0, finishedAt: FieldValue.serverTimestamp() });
  } catch (error) {
    await db.runTransaction(async tx => {
      const lease = (await tx.get(log)).data();
      if (lease?.owner === owner) tx.update(log, {
        status: error.permanent ? 'permanent-failure' : 'failed',
        leaseUntil: 0, error: String(error.message), finishedAt: FieldValue.serverTimestamp(),
      });
    });
    if (!error.permanent) throw error;
  }
}
export async function sendExpo(messages, request = fetch) {
  const response = await request('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: 'Bearer ' + process.env.EXPO_ACCESS_TOKEN } : {}) },
    body: JSON.stringify(messages), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const error = new Error('Expo push HTTP ' + response.status);
    error.permanent = response.status >= 400 && response.status < 500 && response.status !== 429;
    throw error;
  }
  const data = await response.json();
  if (data.errors?.length) throw new Error('Expo rejected the push request.');
  return data.data;
}
