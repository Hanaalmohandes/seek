import type { Day } from '../types';
export function currentWeek(now = new Date()) {
  const today = now.getDay();
  const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today);
  const labels = ['sun','mon','tue','wed','thu'] as const;
  const days = labels.map((id, index) => {
    const date = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index);
    return { id, date: date.getDate(), short: date.toLocaleDateString('en-GB', { weekday: 'short' }), long: date.toLocaleDateString('en-GB', { weekday: 'long' }) };
  });
  return { days, today: today <= 4 ? labels[today] as Day : null, label: sunday.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' – ' + new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate()+4).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
}

export function nextLectureId(lectures: { id: string; day: Day; start: string; end: string }[], now = new Date()) {
  const today = (['sun','mon','tue','wed','thu'] as const)[now.getDay()];
  if (!today) return null;
  const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const next = lectures.filter(l => l.day === today && l.end > time).sort((a, b) => a.start.localeCompare(b.start))[0];
  return next?.id ?? null;
}
