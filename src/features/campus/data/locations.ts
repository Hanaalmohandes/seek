import type { CampusLocation, LocationType } from '../types';

type Place = Omit<CampusLocation, 'latitude' | 'longitude' | 'floor' | 'buildingVerified'> & { floor?: number | null };

const PLACES: Place[] = [
  { id: 'engineering-b', name: 'Faculty of Engineering (Building B)', type: 'faculty', buildingId: 'B', detail: 'University Estates and Facilities directory' },
  { id: 'art-design-10', name: 'Faculty of Art and Design (Building 10)', type: 'faculty', buildingId: '10', detail: 'University Estates and Facilities directory' },
  { id: 'nursing', name: 'Faculty of Nursing', type: 'faculty', buildingId: '17', detail: 'Building 17' },
  { id: 'clinical-rooms', name: 'Clinical Examination Rooms', type: 'lab', buildingId: '17', detail: 'Faculty of Nursing' },
  { id: 'buses', name: 'Buses Area', type: 'facility', buildingId: 'BUS', detail: 'University buses, near Gate 5' },
  { id: 'food-court', name: 'Food Court', type: 'facility', buildingId: '16', detail: 'Food vendors; ramps all around' },
  { id: 'roman-theatre', name: 'Roman Theatre', type: 'facility', buildingId: '16', detail: 'Facing the Food Court' },
  { id: 'eee', name: 'Faculty of E.E.E', type: 'faculty', buildingId: '15', detail: 'Energy and Environmental Engineering' },
  { id: 'mass-comm', name: 'Faculty of Mass Communication', type: 'faculty', buildingId: '13', detail: 'CMM, Building 13' },
  { id: 'media-studios', name: 'Media Studios', type: 'lab', buildingId: '13', detail: 'Faculty of Mass Communication' },
  { id: 'arts-humanities', name: 'Faculty of Arts and Humanities', type: 'faculty', buildingId: 'E', detail: 'Extension E; entrance needs confirmation' },
  { id: 'pharmacy', name: 'Faculty of Pharmacy', type: 'faculty', buildingId: '11', detail: 'Building 11' },
  { id: 'pharmacy-clinic', name: 'Pharmacy Clinic', type: 'facility', buildingId: '11', detail: 'Faculty of Pharmacy' },
  { id: 'pharma-labs', name: 'Pharmaceutical Labs', type: 'lab', buildingId: '11', detail: 'Faculty of Pharmacy' },
  { id: 'library', name: 'Library', type: 'facility', buildingId: '9', detail: 'Print and e-resources, study support' },
  { id: 'student-union', name: 'Student Union Office', type: 'office', buildingId: '9', detail: 'Next to the Library' },
  { id: 'copy-center', name: 'Copy Center', type: 'facility', buildingId: '9', detail: 'Printing and copying, next to the Library' },
  { id: 'baeps', name: 'Faculty of BAEPS', type: 'faculty', buildingId: 'G', detail: 'Business, Economics and Political Science' },
  { id: 'baeps-clinic', name: 'BAEPS Clinic', type: 'facility', buildingId: 'G', detail: 'Faculty of BAEPS' },
  { id: 'stock-market-room', name: 'Stock Market Simulation Room', type: 'lab', buildingId: 'G', detail: 'Faculty of BAEPS' },
  { id: 'engineering', name: 'Faculty of Engineering', type: 'faculty', buildingId: 'A', detail: 'Building A' },
  { id: 'wind-tunnel', name: 'Wind Tunnel Lab (CELT)', type: 'lab', buildingId: 'A', detail: 'Faculty of Engineering' },
  { id: 'eng-labs', name: 'Engineering Labs and Workshop', type: 'lab', buildingId: 'A', detail: 'Faculty of Engineering' },
  { id: 'law', name: 'Faculty of Law', type: 'faculty', buildingId: '14', detail: 'Building 14' },
  { id: 'dentistry', name: 'Faculty of Dentistry', type: 'faculty', buildingId: '12', detail: 'Building 12' },
  { id: 'dental-hospital', name: 'Dental Hospital', type: 'facility', buildingId: '12', detail: 'Faculty of Dentistry' },
  { id: 'dental-labs', name: 'Dental Laboratories', type: 'lab', buildingId: '12', detail: 'Faculty of Dentistry' },
  { id: 'slc', name: 'Student Learning Centre (location unverified)', type: 'facility', buildingId: '10', detail: 'Building assignment needs confirmation' },
  { id: 'art-design', name: 'Faculty of Arts and Design', type: 'faculty', buildingId: '20', detail: 'Opposite the Buses Area' },
  { id: 'ics', name: 'Faculty of ICS', type: 'faculty', buildingId: 'H', detail: 'Informatics and Computer Science' },
  { id: 'it-offices', name: 'IT support (location unverified)', type: 'office', buildingId: 'B', detail: 'Ask university support for the current office location' },
  { id: 'auditorium', name: 'Auditorium', type: 'facility', buildingId: 'C', detail: 'Building C' },
  { id: 'open-air-theatre', name: 'Open-Air Theatre', type: 'facility', buildingId: 'C', detail: 'Next to the Auditorium' },
  { id: 'top-management', name: 'Top Management', type: 'office', buildingId: 'C', detail: 'University leadership offices' },
  { id: 'admission', name: 'Admission Building', type: 'office', buildingId: 'E', detail: 'Applications and enrolment' },
  { id: 'english-dept', name: 'Continuing Education and Classrooms', type: 'faculty', buildingId: 'D', detail: 'School of Continuing Education, Building D' },
];

const directoryMatches = new Set(['nursing','eee','mass-comm','arts-humanities','pharmacy','baeps','engineering','engineering-b','law','dentistry','art-design','art-design-10','ics','admission','english-dept']);

export const LOCATIONS: CampusLocation[] = PLACES.map((p) => ({
  ...p,
  floor: p.floor ?? null,
  buildingVerified: directoryMatches.has(p.id),
}));

export const TYPE_META: Record<LocationType, { label: string; icon: string }> = {
  faculty: { label: 'Faculties', icon: 'school-outline' },
  lab: { label: 'Labs & studios', icon: 'flask-outline' },
  facility: { label: 'Facilities', icon: 'cafe-outline' },
  office: { label: 'Offices', icon: 'briefcase-outline' },
};

export const LOCATION_TYPES = Object.keys(TYPE_META) as LocationType[];

export function floorLabel(floor: number | null) {
  if (floor === null) return null;
  if (floor === 0) return 'ground floor';
  return `floor ${floor}`;
}
