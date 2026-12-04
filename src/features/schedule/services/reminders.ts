import { Platform } from 'react-native';
import type { Lecture } from '../types';
let queue = Promise.resolve();
export function reconcileReminders(lectures: Lecture[], enabled: boolean) {
  const operation = queue.then(async () => {
    if (Platform.OS === 'web') return;
    const notifications = await import('expo-notifications');
    notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    const scheduled = await notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) if (item.identifier.startsWith('seek:lecture:')) await notifications.cancelScheduledNotificationAsync(item.identifier);
    if (!enabled || !(await notifications.getPermissionsAsync()).granted) return;
    await notifications.setNotificationChannelAsync('lectures', { name: 'Lecture reminders', importance: notifications.AndroidImportance.DEFAULT });
    const days = ['sun','mon','tue','wed','thu'];
    try {
      for (const lecture of lectures) {
        if (lecture.reminderMinutes === null) continue;
        const [h,m] = lecture.start.split(':').map(Number);
        const total = h * 60 + m - lecture.reminderMinutes;
        const weekday = ((days.indexOf(lecture.day) + (total < 0 ? -1 : 0) + 7) % 7) + 1;
        const minuteOfDay = (total + 1440) % 1440;
        await notifications.scheduleNotificationAsync({
          identifier: 'seek:lecture:' + lecture.id,
          content: { title: lecture.courseCode + ' · ' + lecture.courseName, body: lecture.room + ' starts at ' + lecture.start, data: { lectureId: lecture.id } },
          trigger: { type: notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60, channelId: 'lectures' },
        });
      }
    } catch {
      for (const item of await notifications.getAllScheduledNotificationsAsync())
        if (item.identifier.startsWith('seek:lecture:')) await notifications.cancelScheduledNotificationAsync(item.identifier);
      throw new Error('Could not schedule reminders. Your lectures are saved; try enabling reminders again.');
    }
  });
  queue = operation.then(() => {}, () => {});
  return operation;
}
export async function requestReminders() {
  if (Platform.OS === 'web') throw new Error('Lecture reminders are available in the phone app.');
  const notifications = await import('expo-notifications');
  await notifications.setNotificationChannelAsync('lectures', { name: 'Lecture reminders', importance: notifications.AndroidImportance.DEFAULT });
  const permission = await notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Notifications are off. Allow them in your phone settings and try again.');
}
