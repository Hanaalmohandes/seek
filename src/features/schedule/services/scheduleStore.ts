import type { Lecture } from '../types';
type Storage = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<unknown> };
export type LectureErrors = Partial<Record<'course' | 'room' | 'time' | 'overlap' | 'reminder', string>>;
const DAY_SHORT: Record<string, string> = { sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu' };
export function validateLecture(lecture: Lecture, others: Lecture[], locationIds: string[]): LectureErrors {
  const errors: LectureErrors = {};
  if (!lecture.courseCode.trim() || !lecture.courseName.trim()) errors.course = 'Enter the course code and name.';
  else if (lecture.courseCode.length > 30 || lecture.courseName.length > 140) errors.course = 'Keep the course code under 30 characters and the name under 140.';
  else if (!['lecture','lab','tutorial'].includes(lecture.type)) errors.course = 'Choose lecture, lab or tutorial.';
  if (!lecture.room.trim()) errors.room = 'Enter a room.';
  else if (!locationIds.includes(lecture.locationId)) errors.room = 'This room isn’t on the campus map. Pick one from the list.';
  const validTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  if (!['sun','mon','tue','wed','thu'].includes(lecture.day)) errors.time = 'Choose a day from Sunday to Thursday.';
  else if (!validTime(lecture.start) || !validTime(lecture.end)) errors.time = 'Use 24-hour times, for example 09:00.';
  else if (lecture.end <= lecture.start) errors.time = 'End time must be after the start time.';
  if (lecture.reminderMinutes !== null && ![5,10,15,30,60].includes(lecture.reminderMinutes))
    errors.reminder = 'Choose a reminder from the list.';
  const clash = !errors.time && others.find(other => other.id !== lecture.id && other.day === lecture.day &&
    lecture.start < other.end && other.start < lecture.end);
  if (clash) errors.overlap = 'Overlaps with ' + clash.courseCode + ' ' + clash.courseName + ', ' + DAY_SHORT[clash.day] + ' ' + clash.start + ' – ' + clash.end + '.';
  return errors;
}
export function scheduleStore(storage: Storage, locationIds: string[]) {
  let pending = Promise.resolve();
  const key = (owner: string) => {
    if (!owner.trim()) throw new Error('Load your profile before editing your schedule.');
    return 'seek:schedule:v1:' + encodeURIComponent(owner);
  };
  async function read(owner: string): Promise<Lecture[]> {
    const raw = await storage.getItem(key(owner));
    if (raw === null) return [];
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows) || !rows.every(row => row && typeof row.id === 'string' &&
      ['courseCode','courseName','room','locationId','day','type','start','end','lecturer'].every(field => typeof row[field] === 'string') &&
      Object.keys(validateLecture(row, [], locationIds)).length === 0) ||
      new Set(rows.map(row => row.id)).size !== rows.length) throw new Error('Saved lectures could not be read.');
    return rows;
  }
  function change(owner: string, update: (rows: Lecture[]) => Lecture[]) {
    const operation = pending.then(async () => {
      const rows = update(await read(owner));
      await storage.setItem(key(owner), JSON.stringify(rows));
      return rows;
    });
    pending = operation.then(() => {}, () => {});
    return operation;
  }
  return {
    async list(owner: string) { await pending; return read(owner); },
    save(owner: string, lecture: Lecture) {
      return change(owner, rows => {
        const errors = validateLecture(lecture, rows, locationIds);
        if (Object.keys(errors).length) throw new Error(Object.values(errors).join(' '));
        const next = { ...lecture, courseCode: lecture.courseCode.trim(), courseName: lecture.courseName.trim(), room: lecture.room.trim(), lecturer: lecture.lecturer.trim() };
        return [...rows.filter(row => row.id !== lecture.id), next].sort((a,b) => a.start.localeCompare(b.start));
      });
    },
    remove(owner: string, id: string) { return change(owner, rows => rows.filter(row => row.id !== id)); },
  };
}
