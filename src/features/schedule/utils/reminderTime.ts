import type { Lecture } from '../types';

const WEEKDAY = { sun: 1, mon: 2, tue: 3, wed: 4, thu: 5 } as const;
const DAY_MINUTES = 24 * 60;

export function reminderTrigger(lecture: Pick<Lecture, 'day' | 'start' | 'reminderMinutes'>) {
  if (lecture.reminderMinutes === null) return null;

  const [hour, minute] = lecture.start.split(':').map(Number);
  let minutes = hour * 60 + minute - lecture.reminderMinutes;
  let weekday: number = WEEKDAY[lecture.day];

  if (minutes < 0) {
    minutes += DAY_MINUTES;
    weekday = weekday === 1 ? 7 : weekday - 1;
  }

  return { weekday, hour: Math.floor(minutes / 60), minute: minutes % 60 };
}
