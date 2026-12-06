import type { Category, Facility } from './types';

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
