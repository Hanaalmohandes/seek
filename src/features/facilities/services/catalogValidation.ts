import type { Facility, Notice } from '../types';
export function isFacility(value: unknown): value is Facility {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return ['id','name','category','building','locationId','description','hours'].every(key => typeof row[key] === 'string') &&
    ['Library','Cafeteria','Clinic','Labs','Services'].includes(row.category as string) &&
    Array.isArray(row.services) && row.services.every(value => typeof value === 'string') &&
    (row.amenities === undefined || (Array.isArray(row.amenities) && row.amenities.every(value => ['Quiet','Power sockets','Wi-Fi','Group tables'].includes(value as string))));
}
export function isNotice(value: unknown): value is Notice {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  const translated = (value: unknown) => !!value && typeof value === 'object' &&
    'title' in value && typeof value.title === 'string' && 'body' in value && typeof value.body === 'string';
  return typeof row.id === 'string' && typeof row.facilityId === 'string' &&
    typeof row.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
    ['Maintenance','Closure','Hours'].includes(row.type as string) && translated(row.en) && translated(row.ar) &&
    (row.closureStart === undefined || (typeof row.closureStart === 'string' && typeof row.closureEnd === 'string'));
}
