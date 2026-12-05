import type { Amenity, Category, Facility, Notice } from './types';

export const reportCategories = ['Incorrect information', 'Access issue', 'Maintenance', 'Other'] as const;
export type Issue = { facilityId: string; category: (typeof reportCategories)[number]; message: string };
export function validateReport(report: Issue) {
  if (!report.facilityId) return 'Choose a facility.';
  if (!reportCategories.includes(report.category)) return 'Choose a valid problem type.';
  const length = report.message.trim().length;
  if (length < 10 || length > 500) return 'Describe the problem in 10 to 500 characters.';
  return null;
}
export function searchFacilities(rows: Facility[], category: Category, text: string) {
  const words = text.trim().toLowerCase().split(/\s+/);
  return rows.filter((f) => {
    const target = [f.name, f.building, f.category, ...f.services].join(' ').toLowerCase();
    return (category === 'All' || f.category === category) && words.every((word) => target.includes(word));
  });
}
type Row = Record<string, unknown>;
const object = (x: unknown): x is Row => !!x && typeof x === 'object';
const hasText = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
function translation(x: unknown) {
  return object(x) && hasText(x.title) && hasText(x.body) ? { title: x.title, body: x.body } : undefined;
}
export function decodeFacility(id: string, raw: unknown): Facility {
  if (
    !object(raw) ||
    ![raw.name, raw.building, raw.locationId, raw.description, raw.hours].every(hasText) ||
    !['Library', 'Cafeteria', 'Clinic', 'Labs', 'Services'].includes(String(raw.category)) ||
    !Array.isArray(raw.services) ||
    !raw.services.every(hasText)
  )
    throw new Error('Invalid facility ' + id);
  return {
    id,
    name: String(raw.name),
    category: raw.category as Category,
    building: String(raw.building),
    locationId: String(raw.locationId),
    description: String(raw.description),
    hours: String(raw.hours),
    services: raw.services,
    amenities: Array.isArray(raw.amenities)
      ? raw.amenities.filter((a): a is Amenity =>
          ['Quiet', 'Power sockets', 'Wi-Fi', 'Group tables'].includes(a)
        )
      : [],
  };
}
function isoDate(value: unknown) {
  const date = object(value) && typeof value.toDate === 'function' ? value.toDate() : new Date(String(value));
  return date instanceof Date && Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}
export function decodeNotice(id: string, raw: unknown): Notice {
  if (
    !object(raw) ||
    !hasText(raw.facilityId) ||
    !['Hours', 'Maintenance', 'Closure'].includes(String(raw.type))
  )
    throw new Error('Invalid announcement ' + id);
  const date =
    object(raw.date) && typeof raw.date.toDate === 'function'
      ? raw.date.toDate()
      : new Date(String(raw.date));
  const en = translation(raw.en);
  if (!en || !(date instanceof Date) || !Number.isFinite(date.getTime()))
    throw new Error('Invalid announcement ' + id);
  return {
    id,
    facilityId: raw.facilityId,
    type: raw.type as Notice['type'],
    date: date.toISOString(),
    closureStart: isoDate(raw.closureStart),
    closureEnd: isoDate(raw.closureEnd),
    en,
    ar: translation(raw.ar) ?? en,
  };
}
export function newestFirst(rows: Notice[]) {
  return [...rows].sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id));
}
