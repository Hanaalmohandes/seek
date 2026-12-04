export const DEFAULT_REMINDER_MINUTES = 30;

export const PROFILE_REMINDER_MINUTES = [10, 15, 30, 60] as const;
export const LECTURE_REMINDER_OPTIONS: (number | null)[] = [null, 5, 10, 15, 30, 60];

export function reminderLabel(minutes: number) {
  return minutes === 60 ? '1 hour before' : `${minutes} minutes before`;
}

export const PROFILE_REMINDER_LABELS = PROFILE_REMINDER_MINUTES.map(reminderLabel);
export const DEFAULT_REMINDER_LABEL = reminderLabel(DEFAULT_REMINDER_MINUTES);

export function reminderMinutesFromLabel(label: string): number | null {
  const minutes = PROFILE_REMINDER_MINUTES.find(value => reminderLabel(value) === label);
  return minutes ?? null;
}

export function defaultLectureReminder(preferences: { remindersEnabled: boolean; reminderTime: string }): number | null {
  if (!preferences.remindersEnabled) return null;
  return reminderMinutesFromLabel(preferences.reminderTime) ?? DEFAULT_REMINDER_MINUTES;
}
