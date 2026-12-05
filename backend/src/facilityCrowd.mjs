import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
const levels = ['Quiet', 'Moderate', 'Busy'];
const lifetime = 30 * 60000;
export const facilityCrowd = onCall(async ({ auth, data }) => {
  if (!auth) throw new HttpsError('unauthenticated', 'Sign in to see crowd reports.');
  const { facilityId, level } = data ?? {};
  if (
    typeof facilityId !== 'string' ||
    !/^[\w-]{1,96}$/.test(facilityId) ||
    (level !== undefined && !levels.includes(level))
  )
    throw new HttpsError('invalid-argument', 'Choose a facility and an available crowd level.');
  const facility = getFirestore().collection('facilities').doc(facilityId);
  if (!(await facility.get()).exists) throw new HttpsError('not-found', 'This facility is unavailable.');
  const reports = facility.collection('crowdReports');
  if (level !== undefined)
    await reports.doc(auth.uid).set({ level, reportedAt: FieldValue.serverTimestamp() });
  const now = Date.now();
  const snapshot = await reports.where('reportedAt', '>', Timestamp.fromMillis(now - lifetime)).get();
  const counts = { Quiet: 0, Moderate: 0, Busy: 0 };
  let latest = 0,
    expires = Infinity,
    own = null;
  for (const row of snapshot.docs) {
    const entry = row.data();
    if (!levels.includes(entry.level)) continue;
    counts[entry.level]++;
    const at = entry.reportedAt.toMillis();
    latest = Math.max(latest, at);
    expires = Math.min(expires, at + lifetime);
    if (row.id === auth.uid) own = entry.level;
  }
  return {
    counts,
    own,
    latestAgeMs: latest ? Math.max(0, now - latest) : null,
    expiresInMs: Number.isFinite(expires) ? expires - now : null,
  };
});
