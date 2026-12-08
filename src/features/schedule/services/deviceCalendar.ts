import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';

import type { Lecture } from '../types';
import { calendarEvent } from './googleCalendar';

const TITLE = 'Seek lectures';

function cairoOffsetMinutes(instant: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(instant).reduce<Record<string, string>>((all, part) => ({ ...all, [part.type]: part.value }), {});
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return Math.round((wall - instant.getTime()) / 60000);
}

export function cairoTime(stamp: string) {
  const guess = new Date(stamp + 'Z');
  return new Date(guess.getTime() - cairoOffsetMinutes(guess) * 60000);
}

async function seekCalendarId() {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  for (const old of calendars.filter(item => item.title === TITLE)) await Calendar.deleteCalendarAsync(old.id);
  const source = Platform.OS === 'ios'
    ? (await Calendar.getDefaultCalendarAsync()).source
    : { isLocalAccount: true, name: TITLE, type: Calendar.SourceType.LOCAL };
  return Calendar.createCalendarAsync({
    title: TITLE, name: TITLE, color: '#C8102E', entityType: Calendar.EntityTypes.EVENT,
    accessLevel: Calendar.CalendarAccessLevel.OWNER, ownerAccount: 'Seek',
    ...(Platform.OS === 'ios' ? { sourceId: source.id } : { source }),
  });
}

export async function syncDeviceCalendar(lectures: Lecture[], owner: string) {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  if (status !== 'granted') throw new Error('Allow calendar access in Settings to add your lectures.');
  const calendarId = await seekCalendarId();
  for (const lecture of lectures) {
    const event = calendarEvent(lecture, owner || 'seek');
    await Calendar.createEventAsync(calendarId, {
      title: event.summary,
      location: event.location,
      notes: event.description,
      startDate: cairoTime(event.start.dateTime),
      endDate: cairoTime(event.end.dateTime),
      timeZone: 'Africa/Cairo',
      recurrenceRule: { frequency: Calendar.Frequency.WEEKLY },
      alarms: lecture.reminderMinutes === null ? [] : [{ relativeOffset: -lecture.reminderMinutes }],
    });
  }
  return lectures.length;
}
