import { Platform } from 'react-native';
import type { Lecture } from '../types';
import { reminderTrigger } from '../utils/reminderTime';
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
    try {
      for (const lecture of lectures) {
        const when = reminderTrigger(lecture);
        if (!when) continue;
        await notifications.scheduleNotificationAsync({
          identifier: 'seek:lecture:' + lecture.id,
          content: { title: lecture.courseCode + ' · ' + lecture.courseName, body: lecture.room + ' starts at ' + lecture.start, data: { lectureId: lecture.id } },
          trigger: { type: notifications.SchedulableTriggerInputTypes.WEEKLY, ...when, channelId: 'lectures' },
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
