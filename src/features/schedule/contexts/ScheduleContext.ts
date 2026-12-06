import { createContext } from 'react';
import type { Day, Lecture } from '../types';
export type ScheduleValue = {
  lectures: Lecture[]; loading: boolean; error: string | null; saving: boolean; reminderError: string | null;
  getLecture: (id: string) => Lecture | undefined;
  lecturesOn: (day: Day) => Lecture[];
  reload: () => void;
  saveLecture: (lecture: Lecture) => Promise<void>;
  deleteLecture: (id: string) => Promise<void>;
  enableReminders: () => Promise<void>;
};
export const ScheduleContext = createContext<ScheduleValue | null>(null);
