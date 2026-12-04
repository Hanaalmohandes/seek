import type { Lecture } from '../types';
const endpoint = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
export const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const encodeId = (value: string) => Array.from(value).map(char => char.codePointAt(0)!.toString(16).padStart(6,'0')).join('');
export function calendarEvent(lecture: Lecture, owner: string, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const date = new Date(today + 'T00:00:00Z');
  const weekdays = ['sun','mon','tue','wed','thu'];
  const target = weekdays.indexOf(lecture.day);
  if (target < 0) throw new Error('Invalid lecture day.');
  date.setUTCDate(date.getUTCDate() + (target - date.getUTCDay() + 7) % 7);
  const stamp = date.toISOString().slice(0,10);
  return {
    id: '5ee' + encodeId(owner + ':' + lecture.id),
    summary: lecture.courseCode + ' · ' + lecture.courseName,
    location: lecture.room + ', British University in Egypt',
    description: lecture.lecturer ? 'Lecturer: ' + lecture.lecturer : 'Seek lecture',
    start: { dateTime: stamp + 'T' + lecture.start + ':00', timeZone: 'Africa/Cairo' },
    end: { dateTime: stamp + 'T' + lecture.end + ':00', timeZone: 'Africa/Cairo' },
    recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=' + ['SU','MO','TU','WE','TH'][target]],
    reminders: { useDefault: false, overrides: lecture.reminderMinutes === null ? [] : [{ method: 'popup', minutes: lecture.reminderMinutes }] },
    extendedProperties: { private: { seekApp: 'seek-v1', seekOwner: encodeId(owner) } },
  };
}
export async function syncGoogleCalendar(lectures: Lecture[], owner: string, token: string, request: typeof fetch = fetch) {
  if (!owner || !token) throw new Error('Connect your Google account before syncing.');
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  async function send(url: string, method = 'GET', body?: unknown) {
    const response = await request(url, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (response.status === 401 || response.status === 403) throw new Error('Google authorization expired or Calendar access was denied. Connect again and allow Calendar access.');
    return response;
  }
  const stored: { id: string; start?: { dateTime?: string }; recurrence?: string[] }[] = [];
  let page: string | undefined;
  do {
    const query = new URLSearchParams({ privateExtendedProperty: 'seekOwner=' + encodeId(owner), maxResults: '2500', ...(page ? { pageToken: page } : {}) });
    const response = await send(endpoint + '?' + query);
    if (!response.ok) throw new Error('Google Calendar could not be read. Please try again.');
    const data = await response.json();
    stored.push(...(data.items ?? []).filter((item: { extendedProperties?: { private?: { seekApp?: string } } }) => item.extendedProperties?.private?.seekApp === 'seek-v1'));
    page = data.nextPageToken;
  } while (page);
  const expected = new Set<string>();
  for (const lecture of lectures) {
    const event = calendarEvent(lecture, owner);
    expected.add(event.id);
    const previous = stored.find(row => row.id === event.id);
    if (previous?.start?.dateTime && previous.recurrence?.[0] === event.recurrence[0]) {
      const date = previous.start.dateTime.slice(0,10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        event.start.dateTime = date + 'T' + lecture.start + ':00';
        event.end.dateTime = date + 'T' + lecture.end + ':00';
      }
    }
    let response = await send(endpoint + '/' + event.id, 'PUT', event);
    if (response.status === 404 || response.status === 410) response = await send(endpoint, 'POST', event);
    if (!response.ok) throw new Error('Some lectures could not be synced. Try again; already synced lectures will be updated without duplicates.');
  }
  for (const event of stored) {
    if (expected.has(event.id)) continue;
    const response = await send(endpoint + '/' + encodeURIComponent(event.id), 'DELETE');
    if (!response.ok && response.status !== 404 && response.status !== 410) throw new Error('Some removed lectures could not be removed from Google. Please sync again.');
  }
  return lectures.length;
}
