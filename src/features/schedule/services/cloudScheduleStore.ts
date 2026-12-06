import { collection, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firebaseSession } from '@/services/firebase';

import type { Lecture } from '../types';
import { validateLecture } from './scheduleStore';

type Change = { action: 'save'; id: string; lecture: Omit<Lecture, 'id'> } | { action: 'delete'; id: string };

export function cloudScheduleStore(locationIds: string[]) {
  let pending = Promise.resolve();
  async function read(uid: string): Promise<Lecture[]> {
    const snapshot = await getDocs(collection(firebaseSession().db, 'users', uid, 'lectures'));
    return snapshot.docs
      .map(row => ({ lecturer: '', reminderMinutes: null, ...row.data(), id: row.id }) as Lecture)
      .sort((a, b) => a.start.localeCompare(b.start));
  }
  function change(uid: string, send: (rows: Lecture[]) => Change) {
    const operation = pending.then(async () => {
      const request = send(await read(uid));
      await httpsCallable(firebaseSession().functions, 'updateLecture')(request);
      return read(uid);
    });
    pending = operation.then(() => {}, () => {});
    return operation;
  }
  return {
    async list(uid: string) { await pending; return read(uid); },
    save(uid: string, lecture: Lecture) {
      return change(uid, rows => {
        const errors = validateLecture(lecture, rows, locationIds);
        if (Object.keys(errors).length) throw new Error(Object.values(errors).join(' '));
        const { id, ...fields } = lecture;
        return { action: 'save', id, lecture: { ...fields, courseCode: fields.courseCode.trim(), courseName: fields.courseName.trim(), room: fields.room.trim(), lecturer: fields.lecturer.trim() } };
      });
    },
    remove(uid: string, id: string) { return change(uid, () => ({ action: 'delete', id })); },
  };
}
