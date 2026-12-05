import { HttpsError } from 'firebase-functions/v2/https';
import locationIds from './location-ids.json' with { type: 'json' };

const knownLocations = new Set(locationIds);
const days = ['sun', 'mon', 'tue', 'wed', 'thu'];
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function invalid(message) { throw new HttpsError('invalid-argument', message); }
function boundedText(value, max, label, optional = false) {
  if (typeof value !== 'string' || (!optional && !value.trim()) || value.trim().length > max) {
    invalid('Check the ' + label + '.');
  }
  return value.trim();
}

export function normalizeLecture(data) {
  if (!data || Array.isArray(data) || typeof data !== 'object') invalid('Supply lecture details.');
  const { type, day, start, end, locationId, reminderMinutes } = data;
  if (!['lecture','lab','tutorial'].includes(type) || !days.includes(day)) invalid('Choose a valid type and weekday.');
  if (!knownLocations.has(locationId)) invalid('Choose a room from the campus catalog.');
  if (typeof start !== 'string' || typeof end !== 'string' || !clock.test(start) || !clock.test(end) || end <= start) {
    invalid('End time must be after start time. Use HH:mm.');
  }
  if (![null, 5, 10, 15, 30, 60].includes(reminderMinutes)) invalid('Choose a supported reminder interval.');
  return {
    courseCode: boundedText(data.courseCode, 32, 'course code'),
    courseName: boundedText(data.courseName, 120, 'course name'),
    room: boundedText(data.room, 100, 'room'),
    lecturer: boundedText(data.lecturer ?? '', 120, 'lecturer', true),
    type, day, start, end, locationId, reminderMinutes,
  };
}

export async function changeLecture(db, uid, input) {
  const { id, action } = input ?? {};
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(id)) invalid('Supply a stable lecture ID.');
  if (!['save','delete'].includes(action)) invalid('Choose save or delete.');
  const next = action === 'save' ? normalizeLecture(input.lecture) : null;
  const user = db.collection('users').doc(uid);
  const lectures = user.collection('lectures');
  const item = lectures.doc(id);
  const lock = user.collection('internal').doc('schedule');
  await db.runTransaction(async tx => {
    // A fixed document serializes even two first inserts into an empty timetable.
    const version = await tx.get(lock);
    const existing = await tx.get(item);
    if (next) {
      const sameDay = await tx.get(lectures.where('day', '==', next.day));
      const conflict = sameDay.docs.some(row => row.id !== id &&
        row.get('start') < next.end && next.start < row.get('end'));
      if (conflict) throw new HttpsError('already-exists', 'This lecture overlaps another class on the same day.');
      tx.set(item, next);
    } else if (existing.exists) {
      tx.delete(item);
    } else {
      return;
    }
    tx.set(lock, { revision: (version.get('revision') ?? 0) + 1 });
  });
  return { id };
}
