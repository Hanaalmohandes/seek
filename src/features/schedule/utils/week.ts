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
