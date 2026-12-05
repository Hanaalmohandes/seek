import type { Amenity, Facility, Notice } from './types';
import type { Lecture } from '../schedule/types';

const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const cairo = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export function campusTime(date: Date) {
  const parts = cairo.formatToParts(date);
  const part = (key: string) => parts.find((p) => p.type === key)?.value ?? '';
  return { day: week.indexOf(part('weekday')), minute: Number(part('hour')) * 60 + Number(part('minute')) };
}
export function clock(minute: number) {
  const h = Math.floor(minute / 60) % 24;
  return (h % 12 || 12) + ':' + String(minute % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
}
type Availability = { state: 'open' | 'closing' | 'closed' | 'unknown'; label: string; remaining?: number };
const closed = (label: string): Availability => ({ state: 'closed', label });
const unknown: Availability = { state: 'unknown', label: 'Check opening times' };
function periodMinutes(text: string) {
  const parts = /^(\d{1,2})(?::([0-5]\d))?\s*(AM|PM)?$/i.exec(text.trim());
  if (!parts) return NaN;
  const hour = Number(parts[1]),
    ap = parts[3]?.toUpperCase();
  if (ap ? hour < 1 || hour > 12 : hour > 23) return NaN;
  return (ap ? (hour % 12) + (ap === 'PM' ? 12 : 0) : hour) * 60 + Number(parts[2] || 0);
}
export function availability(f: Facility, notices: Notice[], date: Date): Availability {
  const now = +date;
  const windows = notices
    .filter((n) => n.facilityId === f.id && n.type === 'Closure' && n.closureStart && n.closureEnd)
    .map((n) => [Date.parse(n.closureStart!), Date.parse(n.closureEnd!)])
    .filter(([start, end]) => start < end && end > now);
  if (windows.some(([start]) => start <= now)) return closed('Temporarily closed');
  const startsIn = Math.min(Infinity, ...windows.map(([start]) => Math.floor((start - now) / 60000)));
  const { day, minute } = campusTime(date);
  let remaining = Infinity;
  const hours = f.hours.trim();
  if (!/^Daily\s*·\s*24 hours$/i.test(hours)) {
    const match =
      /^(Daily|[A-Za-z]{3}(?:\s*[-–]\s*[A-Za-z]{3})?)\s*·\s*([\d: apm]+)\s*[-–]\s*([\d: apm]+)$/i.exec(hours);
    if (!match)
      return /scheduled sessions/i.test(hours)
        ? { state: 'unknown', label: 'Scheduled sessions only' }
        : unknown;
    const [first, last] = match[1].split(/\s*[-–]\s*/);
    const days = [first, last ?? first].map((name) =>
      week.findIndex((w) => w.toLowerCase() === name.toLowerCase())
    );
    const daily = first.toLowerCase() === 'daily';
    const start = periodMinutes(match[2]),
      end = periodMinutes(match[3]);
    if ((!daily && days.includes(-1)) || !Number.isFinite(start + end) || start === end) return unknown;
    // An overnight interval after midnight belongs to the preceding service day.
    const serviceDay = end < start && minute < end ? (day + 6) % 7 : day;
    const scheduled = daily || (serviceDay - days[0] + 7) % 7 <= (days[1] - days[0] + 7) % 7;
    if (!scheduled) return closed('Closed today');
    if (end > start ? minute < start || minute >= end : minute >= end && minute < start)
      return closed(minute < start ? 'Opens at ' + clock(start) : 'Closed for the day');
    remaining = (end - minute + 1440) % 1440;
  }
  remaining = Math.min(remaining, startsIn);
  if (remaining <= 30)
    return {
      state: 'closing',
      label: remaining === 0 ? 'Closing in under 1 min' : 'Closing in ' + remaining + ' min',
      remaining,
    };
  return {
    state: 'open',
    label: remaining < 1440 ? 'Open until ' + clock(minute + remaining) : 'Open 24 hours',
    remaining,
  };
}
export function isOpen(status: Availability) {
  return status.state === 'open' || status.state === 'closing';
}
export function matchesStudy(f: Facility, selected: Amenity[]) {
  const studySpace = f.services.some((service) => service.trim().toLowerCase() === 'study spaces');
  return studySpace && selected.every((a) => f.amenities?.includes(a));
}
export function alternatives(source: Facility, facilities: Facility[], notices: Notice[], when: Date) {
  const normalize = (s: string) => s.trim().toLowerCase();
  const services = new Set(source.services.map(normalize));
  return facilities
    .filter((f) => f.id !== source.id && isOpen(availability(f, notices, when)))
    .map((f) => ({ facility: f, shared: f.services.filter((s) => services.has(normalize(s))) }))
    .filter((row) => row.shared.length)
    .sort((a, b) => b.shared.length - a.shared.length || a.facility.name.localeCompare(b.facility.name));
}
function toMinutes(text: string) {
  const [h, m] = text.split(':').map(Number);
  return h * 60 + m;
}
export function nextClass(lectures: Lecture[], now: Date) {
  const { day, minute } = campusTime(now);
  const today = lectures.filter((l) => l.day === week[day].toLowerCase());
  const ongoing = today.find((l) => toMinutes(l.start) <= minute && minute < toMinutes(l.end));
  const next = today
    .filter((l) => toMinutes(l.start) > minute)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  return { ongoing, next, minute, until: next ? toMinutes(next.start) - minute : undefined };
}
export function visitEstimate(
  f: Facility,
  notices: Notice[],
  now: Date,
  until: number,
  inbound: number,
  visit: number,
  onward: number
) {
  const arrival = new Date(+now + inbound * 60000);
  const atArrival = availability(f, notices, arrival);
  if (!isOpen(atArrival))
    return atArrival.state === 'unknown'
      ? 'Opening hours need confirmation.'
      : 'The facility will be closed when you arrive.';
  if ((atArrival.remaining ?? Infinity) < visit) return 'The facility closes before you can finish.';
  const spare = until - inbound - visit - onward;
  if (spare < 0) return 'You would be ' + -spare + ' min late.';
  return spare === 0 ? 'You would arrive just as class starts.' : 'You have ' + spare + ' min to spare.';
}
